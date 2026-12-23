package com.pawfriends.controllers;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.jayway.jsonpath.JsonPath;

// Things that happen at the same moment: a double tap on "Send request", two admins deciding the same
// request, an owner removing the listing while the admin approves. Exactly one must win; the others
// get a normal 400 / 409 with a message, and nobody is told two opposite things.
class ConcurrencyTest extends ApiTestBase {

    private record Answer(int status, String body) {
    }

    // starts every call on its own thread at the same instant and waits for all the answers
    private List<Answer> atTheSameTime(List<Callable<MockHttpServletResponse>> calls) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(calls.size());
        CountDownLatch go = new CountDownLatch(1);
        try {
            List<Future<Answer>> waiting = new ArrayList<>();
            for (Callable<MockHttpServletResponse> c : calls) {
                waiting.add(pool.submit(() -> {
                    go.await();
                    MockHttpServletResponse res = c.call();
                    return new Answer(res.getStatus(), res.getContentAsString());
                }));
            }
            go.countDown();
            List<Answer> answers = new ArrayList<>();
            for (Future<Answer> f : waiting) {
                answers.add(f.get(60, TimeUnit.SECONDS));
            }
            return answers;
        } finally {
            pool.shutdownNow();
        }
    }

    private Callable<MockHttpServletResponse> doing(MockHttpServletRequestBuilder req, String token, String json) {
        return () -> call(req, token, json).andReturn().getResponse();
    }

    private static long count(List<Answer> answers, int status) {
        return answers.stream().filter(a -> a.status() == status).count();
    }

    private String petStatus(int pet, String token) throws Exception {
        return JsonPath.read(body(call(get("/api/pets/" + pet), token, null)), "$.status");
    }

    private String requestStatus(int request, String token) throws Exception {
        return JsonPath.read(body(call(get("/api/requests/" + request), token, null)), "$.status");
    }

    @Test
    void sixTapsOnSendRequestMakeOneRequest() throws Exception {
        String person = newUser("Double Tapper", newEmail("tap"));
        int pet = shelterPet("Tapper");

        List<Callable<MockHttpServletResponse>> taps = new ArrayList<>();
        for (int i = 0; i < 6; i++) {
            taps.add(doing(post("/api/requests"), person, requestForm(pet)));
        }
        List<Answer> answers = atTheSameTime(taps);

        assertThat(count(answers, 200)).as("answers: %s", answers).isEqualTo(1);
        assertThat(count(answers, 400)).isEqualTo(5);
        assertThat(answers).filteredOn(a -> a.status() == 400)
                .allSatisfy(a -> assertThat(a.body()).contains("You already requested Tapper"));

        List<Integer> mine = JsonPath.read(body(call(get("/api/requests/my"), person, null)), "$[*].id");
        assertThat(mine).hasSize(1);
        call(get("/api/pets/" + pet), null, null).andExpect(
                org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.pendingRequests").value(1));
    }

    @Test
    void requestsForSixPetsAtOnceStopAtThree() throws Exception {
        String person = newUser("Eager Adopter", newEmail("eager"));
        List<Callable<MockHttpServletResponse>> calls = new ArrayList<>();
        for (String name : new String[] { "Aone", "Atwo", "Athree", "Afour", "Afive", "Asix" }) {
            calls.add(doing(post("/api/requests"), person, requestForm(shelterPet(name))));
        }
        List<Answer> answers = atTheSameTime(calls);

        assertThat(count(answers, 200)).as("answers: %s", answers).isEqualTo(3);
        assertThat(answers).filteredOn(a -> a.status() != 200)
                .allSatisfy(a -> {
                    assertThat(a.status()).isEqualTo(400);
                    assertThat(a.body()).contains("at most 3 pending requests");
                });
        List<Integer> mine = JsonPath.read(body(call(get("/api/requests/my"), person, null)), "$[*].id");
        assertThat(mine).hasSize(3);
    }

    @Test
    void approveAndRejectOfTheSameRequestExactlyOneWins() throws Exception {
        String admin = admin();
        String person = newUser("Raced Person", newEmail("raced"));

        for (int round = 0; round < 6; round++) {
            int pet = shelterPet("Racer");
            int request = request(person, pet);
            int notesBefore = ((List<?>) JsonPath.read(body(call(get("/api/notifications"), person, null)), "$[*].id")).size();

            List<Answer> answers = atTheSameTime(List.of(
                    doing(put("/api/admin/requests/" + request + "/approve"), admin, null),
                    doing(put("/api/admin/requests/" + request + "/reject"), admin, "{\"note\":\"Not this time\"}"),
                    doing(put("/api/admin/requests/" + request + "/visit"), admin, "{\"visitDate\":\"2031-01-05T11:00\",\"visitPlace\":\"Shelter\"}")));
            Answer approve = answers.get(0);
            Answer reject = answers.get(1);
            Answer visit = answers.get(2);

            // approve and reject can never both succeed
            assertThat(count(List.of(approve, reject), 200)).as("round %s: %s", round, answers).isEqualTo(1);
            Answer loser = approve.status() == 200 ? reject : approve;
            assertThat(loser.status()).isEqualTo(400);
            assertThat(loser.body()).contains("This request is already ");
            // a visit is fine before the decision, and refused after it
            assertThat(visit.status()).isIn(200, 400);

            String finalStatus = requestStatus(request, person);
            assertThat(finalStatus).isEqualTo(approve.status() == 200 ? "APPROVED" : "REJECTED");
            assertThat(petStatus(pet, null)).isEqualTo(approve.status() == 200 ? "ADOPTED" : "AVAILABLE");

            // the person hears one decision, not "approved" and "not approved" together
            List<String> notes = JsonPath.read(body(call(get("/api/notifications"), person, null)), "$[*].message");
            List<String> fresh = notes.subList(0, notes.size() - notesBefore);
            assertThat(fresh.stream().filter(m -> m.startsWith("Approved!") || m.contains("was not approved")).count())
                    .as("round %s: %s", round, fresh).isEqualTo(1);
        }
    }

    @Test
    void twoAdminsApprovingTwoRequestsForTheSamePetOnlyOneAdopts() throws Exception {
        String admin = admin();
        String one = newUser("First Family", newEmail("one"));
        String two = newUser("Second Family", newEmail("two"));
        int pet = shelterPet("Wanted");
        int r1 = request(one, pet);
        int r2 = request(two, pet);

        List<Answer> answers = atTheSameTime(List.of(
                doing(put("/api/admin/requests/" + r1 + "/approve"), admin, null),
                doing(put("/api/admin/requests/" + r2 + "/approve"), admin, null)));

        assertThat(count(answers, 200)).as("answers: %s", answers).isEqualTo(1);
        assertThat(count(answers, 400)).isEqualTo(1);
        boolean firstWon = answers.get(0).status() == 200;
        assertThat(requestStatus(r1, one)).isEqualTo(firstWon ? "APPROVED" : "REJECTED");
        assertThat(requestStatus(r2, two)).isEqualTo(firstWon ? "REJECTED" : "APPROVED");
    }

    @Test
    void anOwnerRemovingOrEditingTheListingDuringAnApprovalNeverUndoesTheAdoption() throws Exception {
        String admin = admin();
        String owner = newUser("Racing Owner", newEmail("owner"));
        String person = newUser("Racing Adopter", newEmail("adopter"));

        for (int round = 0; round < 6; round++) {
            int pet = JsonPath.read(body(call(post("/api/pets"), owner, petForm("Hurry", "")).andExpect(status().isOk())), "$.id");
            call(put("/api/admin/pets/" + pet + "/approve"), admin, null).andExpect(status().isOk());
            int request = request(person, pet);

            List<Answer> answers = atTheSameTime(List.of(
                    doing(put("/api/admin/requests/" + request + "/approve"), admin, null),
                    doing(put("/api/pets/" + pet + "/withdraw"), owner, null),
                    doing(put("/api/pets/" + pet + "/mine"), owner, petForm("Hurry", ""))));
            Answer approve = answers.get(0);
            Answer withdraw = answers.get(1);
            Answer edit = answers.get(2);

            assertThat(count(List.of(approve, withdraw), 200)).as("round %s: %s", round, answers).isEqualTo(1);
            // the edit is refused while a request is open and after the adoption; only after a withdraw may it pass
            // (editing a withdrawn listing sends it back to review)
            assertThat(edit.status()).isIn(200, 400);

            String pets = petStatus(pet, owner);
            String req = requestStatus(request, person);
            if (approve.status() == 200) {
                assertThat(pets).isEqualTo("ADOPTED");
                assertThat(req).isEqualTo("APPROVED");
                assertThat(withdraw.body()).contains("already adopted");
                assertThat(edit.status()).isEqualTo(400);
            } else {
                assertThat(pets).isEqualTo(edit.status() == 200 ? "REVIEW" : "WITHDRAWN");
                assertThat(req).isEqualTo("REJECTED");
                assertThat(approve.status()).isEqualTo(400);
            }
        }
    }
}
