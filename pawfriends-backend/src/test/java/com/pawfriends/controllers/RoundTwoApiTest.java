package com.pawfriends.controllers;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;

import javax.imageio.ImageIO;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.ResultActions;

import com.jayway.jsonpath.JsonPath;

// Round 2, the API changes of CONTRACT.md: what the owner sees, what the public sees, photos, admin tools.
class RoundTwoApiTest extends ApiTestBase {

    private static byte[] png(int w, int h) throws Exception {
        BufferedImage img = new BufferedImage(w, h, BufferedImage.TYPE_INT_ARGB);
        Graphics2D g = img.createGraphics();
        g.setColor(Color.ORANGE);
        g.fillRect(0, 0, w, h);
        g.dispose();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(img, "png", out);
        return out.toByteArray();
    }

    private ResultActions upload(String token, String contentType, byte[] bytes) throws Exception {
        return mvc.perform(multipart("/api/upload").file(new MockMultipartFile("file", "photo.png", contentType, bytes))
                .header("Authorization", "Bearer " + token));
    }

    @Test
    void theOwnersViewOfAListingFromRequestToHandOver() throws Exception {
        String admin = admin();
        String owner = newUser("Meera Test Family", newEmail("owner"));
        String adopter = newUser("Kiran Test Adopter", newEmail("adopter"));
        String stranger = newUser("Some Stranger", newEmail("stranger"));
        // the owner's own number, different from everyone else's, so the checks below can look for it
        call(put("/api/me"), owner, "{\"name\":\"Meera Test Family\",\"phone\":\"9123456780\",\"city\":\"Pune\"}").andExpect(status().isOk());

        // the owner lists a pet; the admin publishes it from the EDIT form: the owner is still told
        int pet = JsonPath.read(body(call(post("/api/pets"), owner, petForm("Jalebi", "")).andExpect(status().isOk())), "$.id");
        call(put("/api/admin/pets/" + pet), admin, petForm("Jalebi", ",\"status\":\"AVAILABLE\""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("AVAILABLE"));
        assertThat(firstNotification(owner)).isEqualTo("Your listing for Jalebi is now live!");

        // the public sees the owner's FIRST name only
        call(get("/api/pets/" + pet), null, null)
                .andExpect(jsonPath("$.postedByName").value("Meera"))
                .andExpect(jsonPath("$.openRequests").value(0));

        int request = request(adopter, pet);
        assertThat(firstNotification(owner)).startsWith("Kiran from Pune asked to adopt Jalebi");

        // My Pets: the count, and who asked (first name and city; no phone, address or message yet)
        call(get("/api/pets/mine"), owner, null)
                .andExpect(jsonPath("$[0].openRequests").value(1))
                .andExpect(jsonPath("$[0].pendingRequests").value(1));
        call(get("/api/pets/" + pet + "/requests"), owner, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(request))
                .andExpect(jsonPath("$[0].userName").value("Kiran"))
                .andExpect(jsonPath("$[0].userCity").value("Pune"))
                .andExpect(jsonPath("$[0].status").value("PENDING"))
                .andExpect(jsonPath("$[0].requestDate").isNotEmpty())
                .andExpect(jsonPath("$[0].phone").doesNotExist())
                .andExpect(jsonPath("$[0].address").doesNotExist())
                .andExpect(jsonPath("$[0].message").doesNotExist());
        call(get("/api/pets/" + pet + "/requests"), admin, null).andExpect(status().isOk());
        call(get("/api/pets/" + pet + "/requests"), stranger, null).andExpect(status().isNotFound());
        call(get("/api/pets/" + pet + "/requests"), null, null).andExpect(status().isUnauthorized());

        // no edit while someone is waiting (it would hide the pet and freeze the request)
        call(put("/api/pets/" + pet + "/mine"), owner, petForm("Jalebi", ""))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(
                        "1 person already asked for Jalebi. You can edit after the shelter answers them, or remove the listing."));
        // and the admin cannot move it away from AVAILABLE either
        call(put("/api/admin/pets/" + pet), admin, petForm("Jalebi", ",\"status\":\"REVIEW\""))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", startsWith("1 person is still waiting")));

        // a visit is booked: the owner hears about it too
        call(put("/api/admin/requests/" + request + "/visit"), admin, "{\"visitDate\":\"2031-03-04T16:30\",\"visitPlace\":\"Owner's home, Thane\"}")
                .andExpect(status().isOk());
        assertThat(firstNotification(owner)).isEqualTo("Visit booked: Kiran from Pune will meet Jalebi on Tue 4 Mar 2031, 4:30 PM at Owner's home, Thane.");
        call(get("/api/pets/" + pet + "/requests"), owner, null)
                .andExpect(jsonPath("$[0].status").value("VISIT"))
                .andExpect(jsonPath("$[0].visitDate", startsWith("2031-03-04T16:30")))
                .andExpect(jsonPath("$[0].visitPlace").value("Owner's home, Thane"));

        // one request for the admin page, and the numbers for the dashboard
        call(get("/api/admin/requests/" + request), admin, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(request))
                .andExpect(jsonPath("$.user.name").value("Kiran Test Adopter"))
                .andExpect(jsonPath("$.phone").value("9876543299"));
        call(get("/api/admin/requests/999999"), admin, null).andExpect(status().isNotFound());
        call(get("/api/admin/requests/" + request), owner, null).andExpect(status().isForbidden());
        call(get("/api/stats"), admin, null)
                .andExpect(jsonPath("$.upcomingVisits", greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.visitRequests", greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.pendingRequests").isNumber())
                .andExpect(jsonPath("$.review").isNumber())
                .andExpect(jsonPath("$.approvedRequests").isNumber());

        // before the adoption there is no hand-over card, and the adopter does not get the owner's number
        call(get("/api/pets/" + pet + "/adopter"), owner, null).andExpect(status().isNotFound());
        assertThat(body(call(get("/api/requests/" + request), adopter, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("VISIT")))).doesNotContain("ownerPhone").doesNotContain("9123456780");
        assertThat(body(call(get("/api/requests/my"), adopter, null))).doesNotContain("ownerPhone").doesNotContain("9123456780");

        call(put("/api/admin/requests/" + request + "/approve"), admin, null).andExpect(status().isOk());

        // public: first name only. Owner (and admin): the full hand-over details
        call(get("/api/pets/" + pet), null, null)
                .andExpect(jsonPath("$.status").value("ADOPTED"))
                .andExpect(jsonPath("$.adoptedByName").value("Kiran"));
        call(get("/api/pets/adopted"), null, null).andExpect(jsonPath("$[?(@.id == " + pet + ")].adoptedByName", hasItem("Kiran")));
        call(get("/api/pets/" + pet + "/adopter"), owner, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Kiran Test Adopter"))
                .andExpect(jsonPath("$.phone").value("9876543299"))
                .andExpect(jsonPath("$.city").value("Pune"))
                .andExpect(jsonPath("$.adoptedDate").isNotEmpty());
        call(get("/api/pets/" + pet + "/adopter"), admin, null).andExpect(status().isOk());
        call(get("/api/pets/" + pet + "/adopter"), stranger, null).andExpect(status().isNotFound());
        call(get("/api/pets/" + pet + "/adopter"), adopter, null).andExpect(status().isNotFound());
        call(get("/api/pets/" + pet + "/adopter"), null, null).andExpect(status().isUnauthorized());

        // WhatsApp chat for the hand-over: after approval the adopter gets the owner's number (9123456780, set
        // in the profile above) in their own request, and only there: not the public, not a stranger, not the owner
        call(get("/api/requests/" + request), adopter, null)
                .andExpect(jsonPath("$.status").value("APPROVED"))
                .andExpect(jsonPath("$.ownerPhone").value("9123456780"));
        call(get("/api/requests/" + request), stranger, null).andExpect(status().isForbidden());
        call(get("/api/requests/" + request), owner, null).andExpect(status().isForbidden());
        call(get("/api/requests/" + request), null, null).andExpect(status().isUnauthorized());
        for (String viewer : new String[] { null, stranger }) {
            assertThat(body(call(get("/api/pets/" + pet), viewer, null).andExpect(status().isOk())))
                    .doesNotContain("9123456780").doesNotContain("9876543299").doesNotContainIgnoringCase("phone");
        }
        assertThat(body(call(get("/api/pets/adopted"), null, null))).doesNotContainIgnoringCase("phone");
        assertThat(body(call(get("/api/stories"), null, null))).doesNotContainIgnoringCase("phone");

        // a shelter pet has no owner: no number, also after approval
        int shelterPet = shelterPet("Imarti");
        int second = request(adopter, shelterPet);
        call(put("/api/admin/requests/" + second + "/approve"), admin, null).andExpect(status().isOk());
        assertThat(body(call(get("/api/requests/" + second), adopter, null)
                .andExpect(jsonPath("$.status").value("APPROVED")))).doesNotContain("ownerPhone");

        // a rejected request never carries it
        int other = JsonPath.read(body(call(post("/api/pets"), owner, petForm("Barfi", "")).andExpect(status().isOk())), "$.id");
        call(put("/api/admin/pets/" + other), admin, petForm("Barfi", ",\"status\":\"AVAILABLE\"")).andExpect(status().isOk());
        int third = request(stranger, other);
        call(put("/api/admin/requests/" + third + "/reject"), admin, null).andExpect(status().isOk());
        assertThat(body(call(get("/api/requests/" + third), stranger, null)
                .andExpect(jsonPath("$.status").value("REJECTED")))).doesNotContain("ownerPhone").doesNotContain("9123456780");
    }

    @Test
    void publicStatsHaveNoReviewOrRequestCounts() throws Exception {
        String user = newUser("Plain User", newEmail("plain"));
        for (String token : new String[] { null, user }) {
            call(get("/api/stats"), token, null)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.pets").isNumber())
                    .andExpect(jsonPath("$.available").isNumber())
                    .andExpect(jsonPath("$.adopted").isNumber())
                    .andExpect(jsonPath("$.stories").isNumber())
                    .andExpect(jsonPath("$.perCategory.Dog").isNumber())
                    .andExpect(jsonPath("$.review").doesNotExist())
                    .andExpect(jsonPath("$.pendingRequests").doesNotExist())
                    .andExpect(jsonPath("$.visitRequests").doesNotExist())
                    .andExpect(jsonPath("$.approvedRequests").doesNotExist())
                    .andExpect(jsonPath("$.upcomingVisits").doesNotExist());
        }
    }

    @Test
    void bookedVisitsAreListedInVisitOrder() throws Exception {
        String admin = admin();
        String late = newUser("Late Visitor", newEmail("late"));
        String early = newUser("Early Visitor", newEmail("early"));
        int lateRequest = request(late, shelterPet("Imli"));
        int earlyRequest = request(early, shelterPet("Kaju"));
        call(put("/api/admin/requests/" + lateRequest + "/visit"), admin, "{\"visitDate\":\"2032-06-20T10:00\",\"visitPlace\":\"Shelter\"}").andExpect(status().isOk());
        call(put("/api/admin/requests/" + earlyRequest + "/visit"), admin, "{\"visitDate\":\"2032-06-10T10:00\",\"visitPlace\":\"Shelter\"}").andExpect(status().isOk());

        String body = body(call(get("/api/admin/requests?status=VISIT"), admin, null).andExpect(status().isOk()));
        List<String> dates = JsonPath.read(body, "$[*].visitDate");
        assertThat(dates).isSorted();
        List<Integer> ids = JsonPath.read(body, "$[*].id");
        assertThat(ids.indexOf(earlyRequest)).isLessThan(ids.indexOf(lateRequest));    // the newer request, but the earlier visit
    }

    @Test
    void theOwnerHearsWhenARequestIsCancelledAndCanThenEditAndRemoveThePhoto() throws Exception {
        String admin = admin();
        String owner = newUser("Farah Owner", newEmail("owner"));
        String adopter = newUser("Vikram Asker", newEmail("asker"));

        String photo = JsonPath.read(body(upload(owner, "image/png", png(60, 40)).andExpect(status().isOk())), "$.url");
        int pet = JsonPath.read(body(call(post("/api/pets"), owner, petForm("Barfi", ",\"imageUrl\":\"" + photo + "\"")).andExpect(status().isOk())), "$.id");
        call(put("/api/admin/pets/" + pet + "/approve"), admin, null).andExpect(status().isOk());

        int request = request(adopter, pet);
        call(put("/api/requests/" + request + "/cancel"), adopter, null).andExpect(status().isOk());
        assertThat(firstNotification(owner)).isEqualTo("Vikram cancelled their request for Barfi.");

        // nobody is waiting any more: the edit goes through. No "imageUrl" in the form keeps the photo...
        call(put("/api/pets/" + pet + "/mine"), owner, petForm("Barfi", ""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REVIEW"))
                .andExpect(jsonPath("$.imageUrl").value(photo));
        mvc.perform(get(photo)).andExpect(status().isOk());
        // ...and an empty one removes it, from the listing and from the server
        call(put("/api/pets/" + pet + "/mine"), owner, petForm("Barfi", ",\"imageUrl\":\"\""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.imageUrl").doesNotExist());
        mvc.perform(get(photo)).andExpect(status().isNotFound());

        // the admin's edit form clears a photo the same way
        String second = JsonPath.read(body(upload(owner, "image/png", png(60, 40)).andExpect(status().isOk())), "$.url");
        call(put("/api/admin/pets/" + pet), admin, petForm("Barfi", ",\"imageUrl\":\"" + second + "\"")).andExpect(jsonPath("$.imageUrl").value(second));
        call(put("/api/admin/pets/" + pet), admin, petForm("Barfi", ",\"imageUrl\":\"\"")).andExpect(jsonPath("$.imageUrl").doesNotExist());
    }

    @Test
    void anUploadIsCheckedSavedAsACleanJpgAndServedWithALongCacheTime() throws Exception {
        String user = newUser("Photo Person", newEmail("photo"));

        // a real PNG, 3200 px wide: comes back as a JPG of at most 1600 px
        String url = JsonPath.read(body(upload(user, "image/png", png(3200, 800)).andExpect(status().isOk())), "$.url");
        assertThat(url).matches("/uploads/[0-9a-f-]{36}\\.jpg");
        byte[] saved = mvc.perform(get(url))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", containsString("max-age=31536000")))
                .andExpect(header().string("Cache-Control", containsString("public")))
                .andExpect(header().string("Cache-Control", containsString("immutable")))
                .andReturn().getResponse().getContentAsByteArray();
        assertThat(saved[0] & 0xFF).isEqualTo(0xFF);
        assertThat(saved[1] & 0xFF).isEqualTo(0xD8);
        BufferedImage img = ImageIO.read(new ByteArrayInputStream(saved));
        assertThat(img.getWidth()).isEqualTo(1600);
        assertThat(img.getHeight()).isEqualTo(400);

        // the label says "image/png" but the bytes are a web page: refused
        upload(user, "image/png", "<html><script>alert(document.domain)</script></html>".getBytes(StandardCharsets.UTF_8))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Only JPG, PNG or WEBP photos are allowed"));
        // PNG header, then rubbish: refused too
        byte[] broken = png(10, 10);
        java.util.Arrays.fill(broken, 16, broken.length, (byte) 7);
        upload(user, "image/png", broken).andExpect(status().isBadRequest());
        // a real photo with the wrong label is fine: only the bytes count
        upload(user, "application/octet-stream", png(20, 20)).andExpect(status().isOk());
        // no login, no upload
        mvc.perform(multipart("/api/upload").file(new MockMultipartFile("file", "p.png", "image/png", png(5, 5)))).andExpect(status().isUnauthorized());
    }

    @Test
    void twentyUploadsADayPerPerson() throws Exception {
        String user = newUser("Busy Uploader", newEmail("busy"));
        String other = newUser("Other Uploader", newEmail("other"));
        byte[] photo = png(8, 8);
        for (int i = 0; i < 20; i++) {
            upload(user, "image/png", photo).andExpect(status().isOk());
        }
        upload(user, "image/png", photo)
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.message").value("You can upload 20 photos a day. Please try again tomorrow."));
        upload(other, "image/png", photo).andExpect(status().isOk());      // the limit is per person
    }

    @Test
    void blockingAPersonRejectsTheirOpenRequestsAndUnblockingDoesNotBringThemBack() throws Exception {
        String admin = admin();
        String email = newEmail("blocked");
        String person = newUser("Blocked Person", email);
        int userId = userRepository.findByEmailIgnoreCase(email).orElseThrow().getId();
        int pet = shelterPet("Laddu");
        int request = request(person, pet);
        call(get("/api/pets/" + pet), null, null).andExpect(jsonPath("$.pendingRequests").value(1));

        call(put("/api/admin/users/" + userId + "/toggle-active"), admin, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false));

        call(get("/api/admin/requests/" + request), admin, null)
                .andExpect(jsonPath("$.status").value("REJECTED"))
                .andExpect(jsonPath("$.adminNote").value("This account was blocked"));
        call(get("/api/pets/" + pet), null, null).andExpect(jsonPath("$.pendingRequests").value(0));
        call(put("/api/admin/requests/" + request + "/approve"), admin, null)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("This request is already rejected"));
        call(get("/api/me"), person, null).andExpect(status().isUnauthorized());      // a blocked person is logged out

        call(put("/api/admin/users/" + userId + "/toggle-active"), admin, null).andExpect(jsonPath("$.active").value(true));
        call(get("/api/requests/" + request), person, null).andExpect(jsonPath("$.status").value("REJECTED"));
    }

    @Test
    void deletingAPetTellsThePeopleWhoWereWaiting() throws Exception {
        String admin = admin();
        String person = newUser("Waiting Person", newEmail("waiting"));
        int pet = shelterPet("Chikki");
        int request = request(person, pet);
        call(put("/api/admin/requests/" + request + "/visit"), admin, "{\"visitDate\":\"2031-01-05T11:00\",\"visitPlace\":\"Shelter\"}").andExpect(status().isOk());

        call(delete("/api/admin/pets/" + pet), admin, null).andExpect(status().isOk());

        assertThat(firstNotification(person)).startsWith("The listing for Chikki was removed");
        call(get("/api/pets/" + pet), null, null).andExpect(status().isNotFound());
        call(get("/api/requests/my"), person, null).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void aNoteOf300CharactersIsSavedAndLongerIsRefusedWithAClearMessage() throws Exception {
        String admin = admin();
        String person = newUser("Note Person", newEmail("note"));
        int first = request(person, shelterPet("Gulab"));
        int second = request(person, shelterPet("Jamun"));
        String note = "x".repeat(300);

        call(put("/api/admin/requests/" + first + "/visit"), admin, "{\"visitDate\":\"2031-01-05T11:00\",\"visitPlace\":\"Shelter\",\"note\":\"" + note + "\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.adminNote").value(note));
        call(put("/api/admin/requests/" + second + "/reject"), admin, "{\"note\":\"" + note + "\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.adminNote").value(note));
        call(put("/api/admin/requests/" + first + "/reject"), admin, "{\"note\":\"" + note + "x\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Note: please keep it under 300 characters"));
    }
}
