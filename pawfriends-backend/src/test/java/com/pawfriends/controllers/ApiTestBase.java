package com.pawfriends.controllers;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;

import org.junit.jupiter.api.BeforeEach;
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
import com.pawfriends.models.OtpCode;
import com.pawfriends.repositories.OtpCodeRepository;
import com.pawfriends.repositories.UserRepository;
import com.pawfriends.services.OtpService;

// Shared helpers for the tests that run the whole app on H2 with the sample data.
// Every test makes its own people (…@example.com, never a real address) and its own pets.
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
abstract class ApiTestBase {

    protected static final String PASSWORD = "Test@1234";
    private static int counter = 0;

    @Autowired protected MockMvc mvc;
    @Autowired protected RateLimiter rateLimiter;
    @Autowired protected OtpCodeRepository otpCodeRepository;
    @Autowired protected UserRepository userRepository;

    @BeforeEach
    void freshLimits() {
        rateLimiter.reset();
    }

    protected static synchronized String newEmail(String word) {
        return word + "." + (++counter) + "." + System.nanoTime() + "@example.com";
    }

    protected ResultActions call(MockHttpServletRequestBuilder req, String token, String json) throws Exception {
        if (token != null) req.header("Authorization", "Bearer " + token);
        if (json != null) req.contentType(MediaType.APPLICATION_JSON).content(json);
        return mvc.perform(req);
    }

    protected String body(ResultActions result) throws Exception {
        return result.andReturn().getResponse().getContentAsString();
    }

    protected String login(String email, String password) throws Exception {
        String body = body(call(post("/api/auth/login"), null, "{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}")
                .andExpect(status().isOk()));
        return JsonPath.read(body, "$.token");
    }

    protected String admin() throws Exception {
        return login("vineet@gmail.com", "Vineet@123");
    }

    protected static String registerForm(String name, String email, String password) {
        return "{\"name\":\"" + name + "\",\"email\":\"" + email + "\",\"password\":\"" + password
                + "\",\"phone\":\"9876543210\",\"city\":\"Pune\"}";
    }

    protected String latestCode(String email) {
        return otpCodeRepository.findFirstByEmailIgnoreCaseAndPurposeOrderByIdDesc(email, OtpService.VERIFY_EMAIL).orElseThrow().getCode();
    }

    // pretend the last code was sent two minutes ago, so the "wait 60 seconds" rule lets the next one out
    protected void twoMinutesLater(String email) {
        for (OtpCode otp : otpCodeRepository.findAll()) {
            if (otp.getEmail().equals(email)) {
                otp.setCreatedAt(LocalDateTime.now().minusMinutes(2));
                otpCodeRepository.save(otp);
            }
        }
    }

    // registers and verifies a new person, returns their token
    protected String newUser(String name, String email) throws Exception {
        rateLimiter.reset();
        call(post("/api/auth/register"), null, registerForm(name, email, PASSWORD)).andExpect(status().isOk());
        String body = body(call(post("/api/auth/verify-email"), null, "{\"email\":\"" + email + "\",\"code\":\"" + latestCode(email) + "\"}")
                .andExpect(status().isOk()));
        return JsonPath.read(body, "$.token");
    }

    protected static String petForm(String name, String extraJson) {
        return "{\"name\":\"" + name + "\",\"breed\":\"Indie\",\"age\":\"2 years\",\"gender\":\"Male\",\"size\":\"Medium\","
                + "\"city\":\"Pune\",\"description\":\"A calm test pet who loves walks\",\"categoryId\":1" + extraJson + "}";
    }

    // the admin adds a pet: AVAILABLE straight away
    protected int shelterPet(String name) throws Exception {
        return JsonPath.read(body(call(post("/api/admin/pets"), admin(), petForm(name, "")).andExpect(status().isOk())), "$.id");
    }

    protected static String requestForm(int petId) {
        return "{\"petId\":" + petId + ",\"message\":\"We have a garden and lots of time\",\"homeType\":\"House\","
                + "\"experience\":\"First pet\",\"phone\":\"9876543299\",\"address\":\"12 MG Road, Pune\"}";
    }

    protected int request(String token, int petId) throws Exception {
        return JsonPath.read(body(call(post("/api/requests"), token, requestForm(petId)).andExpect(status().isOk())), "$.id");
    }

    protected String firstNotification(String token) throws Exception {
        return JsonPath.read(body(call(get("/api/notifications"), token, null)), "$[0].message");
    }
}
