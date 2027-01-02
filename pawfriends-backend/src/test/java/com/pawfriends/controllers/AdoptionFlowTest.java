package com.pawfriends.controllers;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.jayway.jsonpath.JsonPath;
import com.pawfriends.config.RateLimiter;
import com.pawfriends.repositories.OtpCodeRepository;
import com.pawfriends.repositories.UserRepository;
import com.pawfriends.services.AuthService;
import com.pawfriends.services.OtpService;

// The whole app on H2 with the sample data: listings, the visit step, hidden pets, tokens, limits.
// Each test uses its own pets and users, so the order does not matter.
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AdoptionFlowTest {

    @Autowired private MockMvc mvc;
    @Autowired private RateLimiter rateLimiter;
    @Autowired private OtpCodeRepository otpCodeRepository;
    @Autowired private UserRepository userRepository;

    @BeforeEach
    void freshLimits() {
        rateLimiter.reset();
    }

    private String login(String email, String password) throws Exception {
        String body = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.token");
    }

    private ResultActions call(MockHttpServletRequestBuilder req, String token, String json) throws Exception {
        if (token != null) req.header("Authorization", "Bearer " + token);
        if (json != null) req.contentType(MediaType.APPLICATION_JSON).content(json);
        return mvc.perform(req);
    }

    private int petId(String name) throws Exception {
        String body = mvc.perform(get("/api/pets")).andReturn().getResponse().getContentAsString();
        List<Integer> ids = JsonPath.read(body, "$[?(@.name == '" + name + "')].id");
        return ids.get(0);
    }

    private static String petForm(String name, String description) {
        return "{\"name\":\"" + name + "\",\"breed\":\"Indie\",\"age\":\"2 years\",\"gender\":\"Male\",\"size\":\"Medium\","
                + "\"city\":\"Pune\",\"description\":\"" + description + "\",\"categoryId\":1}";
    }

    private static String requestForm(int petId) {
        return "{\"petId\":" + petId + ",\"message\":\"We have a garden and lots of time\",\"homeType\":\"House\","
                + "\"experience\":\"First pet\",\"phone\":\"9876543299\",\"address\":\"12 MG Road, Pune\"}";
    }

    @Test
    void aListingIsHiddenUntilApprovedTheOwnerCannotRequestItCanEditAndWithdrawIt() throws Exception {
        String amit = login("amit@gmail.com", "Amit@123");
        String priya = login("priya@gmail.com", "Priya@123");
        String admin = login("vineet@gmail.com", "Vineet@123");
        int amitId = userRepository.findByEmailIgnoreCase("amit@gmail.com").orElseThrow().getId();

        String body = call(post("/api/pets"), amit, petForm("Bruno", "Calm indie dog who loves walks"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REVIEW"))
                .andExpect(jsonPath("$.postedById").value(amitId))
                .andReturn().getResponse().getContentAsString();
        int bruno = JsonPath.read(body, "$.id");

        // hidden: 404 for visitors and other users, open for the owner and the admin
        call(get("/api/pets/" + bruno), null, null).andExpect(status().isNotFound()).andExpect(jsonPath("$.message").value("Pet not found"));
        call(get("/api/pets/" + bruno), priya, null).andExpect(status().isNotFound());
        call(get("/api/pets/" + bruno), amit, null).andExpect(status().isOk());
        call(get("/api/pets/" + bruno), admin, null).andExpect(status().isOk());
        call(post("/api/favorites/" + bruno), priya, null).andExpect(status().isNotFound());
        mvc.perform(get("/api/pets")).andExpect(jsonPath("$[*].id", org.hamcrest.Matchers.not(hasItem(bruno))));

        // the owner cannot ask for their own pet
        call(post("/api/requests"), amit, requestForm(bruno))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("This is your own listing"));

        // admin rejects with a reason, the owner fixes it, it goes back to review, then goes live
        call(put("/api/admin/pets/" + bruno + "/reject"), admin, "{\"note\":\"Please add a real photo\"}")
                .andExpect(jsonPath("$.status").value("REJECTED"))
                .andExpect(jsonPath("$.reviewNote").value("Please add a real photo"));
        call(put("/api/pets/" + bruno + "/mine"), priya, petForm("Bruno", "Not my dog at all, sorry")).andExpect(status().isNotFound());
        call(put("/api/pets/" + bruno + "/mine"), amit, petForm("Bruno", "Calm indie dog, new photo added"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REVIEW"))
                .andExpect(jsonPath("$.reviewNote").doesNotExist());
        call(put("/api/admin/pets/" + bruno + "/approve"), admin, null).andExpect(jsonPath("$.status").value("AVAILABLE"));
        call(get("/api/pets/" + bruno), null, null).andExpect(status().isOk());

        // someone asks: the owner is told
        body = call(post("/api/requests"), priya, requestForm(bruno)).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        int priyasRequest = JsonPath.read(body, "$.id");
        call(get("/api/notifications"), amit, null)
                .andExpect(jsonPath("$[0].message", startsWith("Priya from Mumbai asked to adopt Bruno")));

        // the owner withdraws: hidden again, the open request is closed
        call(put("/api/pets/" + bruno + "/withdraw"), amit, null).andExpect(jsonPath("$.status").value("WITHDRAWN"));
        call(get("/api/pets/" + bruno), null, null).andExpect(status().isNotFound());
        call(get("/api/requests/" + priyasRequest), priya, null).andExpect(jsonPath("$.status").value("REJECTED"));
    }

    @Test
    void aRejectedPersonCannotAskForTheSamePetAgain() throws Exception {
        String sneha = login("sneha@gmail.com", "Sneha@123");   // her request for Mithu was rejected

        call(post("/api/requests"), sneha, requestForm(petId("Mithu")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("The shelter already decided on this request"));
    }

    @Test
    void requestThenVisitThenApprove() throws Exception {
        String neha = login("neha@gmail.com", "Neha@123");
        String admin = login("vineet@gmail.com", "Vineet@123");
        int misty = petId("Misty");

        String body = call(post("/api/requests"), neha, requestForm(misty))
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andReturn().getResponse().getContentAsString();
        int id = JsonPath.read(body, "$.id");

        call(put("/api/admin/requests/" + id + "/visit"), admin, "{\"visitDate\":\"2020-01-05T11:00\",\"visitPlace\":\"Shelter\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.visitDate").value("Please choose a visit time in the future"));
        call(put("/api/admin/requests/" + id + "/visit"), admin,
                "{\"visitDate\":\"2030-01-05T11:00\",\"visitPlace\":\"Animal Haven shelter, Thane\",\"note\":\"Bring an ID\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("VISIT"))
                .andExpect(jsonPath("$.visitDate", startsWith("2030-01-05T11:00")))
                .andExpect(jsonPath("$.visitPlace").value("Animal Haven shelter, Thane"));
        call(get("/api/pets/" + misty), null, null)
                .andExpect(jsonPath("$.status").value("AVAILABLE"))
                .andExpect(jsonPath("$.pendingRequests").value(1));

        // a VISIT still counts as open: no second request for the same pet
        call(post("/api/requests"), neha, requestForm(misty)).andExpect(status().isBadRequest());

        call(put("/api/admin/requests/" + id + "/approve"), admin, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));
        call(get("/api/pets/" + misty), null, null).andExpect(jsonPath("$.status").value("ADOPTED"));

        // an adopted pet keeps its history
        call(delete("/api/admin/pets/" + misty), admin, null)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Adopted pets keep their history and can't be deleted"));
    }

    @Test
    void oldTokensStopWorkingAfterAPasswordChange() throws Exception {
        String email = "tara.test@example.com";
        call(post("/api/auth/register"), null,
                "{\"name\":\"Tara\",\"email\":\"" + email + "\",\"password\":\"Tara@1234\",\"phone\":\"9876543298\",\"city\":\"Pune\"}")
                .andExpect(status().isOk());

        // registering again before verifying must not change the name or password
        call(post("/api/auth/register"), null,
                "{\"name\":\"Mallory\",\"email\":\"" + email + "\",\"password\":\"Evil@1234\",\"phone\":\"9876543297\",\"city\":\"Pune\"}");
        assertThat(userRepository.findByEmailIgnoreCase(email).orElseThrow().getName()).isEqualTo("Tara");

        String code = otpCodeRepository.findFirstByEmailIgnoreCaseAndPurposeOrderByIdDesc(email, OtpService.VERIFY_EMAIL).orElseThrow().getCode();
        String body = call(post("/api/auth/verify-email"), null, "{\"email\":\"" + email + "\",\"code\":\"" + code + "\"}")
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String oldToken = JsonPath.read(body, "$.token");
        call(post("/api/auth/login"), null, "{\"email\":\"" + email + "\",\"password\":\"Evil@1234\"}").andExpect(status().isBadRequest());

        body = call(put("/api/me/password"), oldToken, "{\"oldPassword\":\"Tara@1234\",\"newPassword\":\"Tara@5678\"}")
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String newToken = JsonPath.read(body, "$.token");

        call(get("/api/me"), oldToken, null)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Please log in first"));
        call(get("/api/me"), newToken, null).andExpect(status().isOk());

        call(post("/api/auth/logout-all"), newToken, null).andExpect(status().isOk());
        call(get("/api/me"), newToken, null).andExpect(status().isUnauthorized());
    }

    @Test
    void demoAccountPasswordsCannotBeChangedOrReset() throws Exception {
        String amit = login("amit@gmail.com", "Amit@123");

        call(post("/api/auth/forgot-password"), null, "{\"email\":\"vineet@gmail.com\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(AuthService.DEMO_PASSWORD_LOCKED));
        call(put("/api/me/password"), amit, "{\"oldPassword\":\"Amit@123\",\"newPassword\":\"Amit@5678\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(AuthService.DEMO_PASSWORD_LOCKED));
    }

    @Test
    void tooManyTriesGive429() throws Exception {
        String contact = "{\"name\":\"Ravi\",\"email\":\"ravi@example.com\",\"subject\":\"Hello\",\"message\":\"Just saying hello to you\"}";
        for (int i = 0; i < 5; i++) {
            call(post("/api/contact"), null, contact).andExpect(status().isOk());
        }
        call(post("/api/contact"), null, contact)
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.message").value("Too many tries. Please wait a few minutes."));

        String wrong = "{\"email\":\"rohit@gmail.com\",\"password\":\"Wrong@123\"}";
        for (int i = 0; i < 10; i++) {
            call(post("/api/auth/login"), null, wrong).andExpect(status().isBadRequest());
        }
        call(post("/api/auth/login"), null, wrong).andExpect(status().isTooManyRequests());
    }

    @Test
    void errorsAreAlwaysJson() throws Exception {
        String amit = login("amit@gmail.com", "Amit@123");
        String admin = login("vineet@gmail.com", "Vineet@123");

        call(post("/api/auth/register"), null, "{\"name\":\"A1\",\"email\":\"a@b\",\"password\":\"x\",\"phone\":\"1\",\"city\":\"P\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").isNotEmpty())
                .andExpect(jsonPath("$.errors.email").isNotEmpty())
                .andExpect(jsonPath("$.errors.password").isNotEmpty());
        call(get("/api/admin/users"), amit, null)
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("You are not allowed to do this"));
        call(delete("/api/ping"), amit, null)
                .andExpect(status().isMethodNotAllowed())
                .andExpect(jsonPath("$.message").isNotEmpty());
        call(put("/api/admin/categories/2"), admin, "{\"name\":\"Dog\",\"icon\":\"x\"}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Another category already has this name"));
    }
}
