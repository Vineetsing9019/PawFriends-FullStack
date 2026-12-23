package com.pawfriends.controllers;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;

import com.pawfriends.config.CleanupJob;
import com.pawfriends.models.OtpCode;
import com.pawfriends.models.User;
import com.pawfriends.services.AuthService;
import com.pawfriends.services.OtpService;

// Round 2, sign-up safety: the password belongs to the code, answers do not give away who has
// an account, and the limits cannot be skipped with a made-up X-Forwarded-For header.
class RoundTwoAuthTest extends ApiTestBase {

    @Autowired private CleanupJob cleanupJob;

    private void verify(String email, String code, int expectedStatus) throws Exception {
        call(post("/api/auth/verify-email"), null, "{\"email\":\"" + email + "\",\"code\":\"" + code + "\"}")
                .andExpect(status().is(expectedStatus));
    }

    @Test
    void registeringSomeoneElsesEmailFirstDoesNotGiveYouTheirAccount() throws Exception {
        String email = newEmail("victim");

        // a stranger registers the email first and never verifies (they cannot read the inbox)
        call(post("/api/auth/register"), null, registerForm("Test Attacker", email, "Attack@123")).andExpect(status().isOk());
        twoMinutesLater(email);

        // the real owner registers later: no hint that someone was there before, and a code for THIS form
        call(post("/api/auth/register"), null, registerForm("Real Owner", email, "Victim@123"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message", startsWith("We sent a 6-digit code to " + email)));
        String ownersCode = latestCode(email);

        call(post("/api/auth/verify-email"), null, "{\"email\":\"" + email + "\",\"code\":\"" + ownersCode + "\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.name").value("Real Owner"));

        login(email, "Victim@123");
        call(post("/api/auth/login"), null, "{\"email\":\"" + email + "\",\"password\":\"Attack@123\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Wrong email or password."));
    }

    @Test
    void anEarlierCodeStillSetsWhatItWasSentForAndALaterRegisterCannotChangeThat() throws Exception {
        String email = newEmail("first");

        call(post("/api/auth/register"), null, registerForm("First Person", email, "First@1234")).andExpect(status().isOk());
        String firstCode = latestCode(email);
        twoMinutesLater(email);
        call(post("/api/auth/register"), null, registerForm("Second Person", email, "Second@1234")).andExpect(status().isOk());
        String secondCode = latestCode(email);
        assertThat(secondCode).isNotNull();

        // the account row was not touched by the second form
        assertThat(userRepository.findByEmailIgnoreCase(email).orElseThrow().getName()).isEqualTo("First Person");

        call(post("/api/auth/verify-email"), null, "{\"email\":\"" + email + "\",\"code\":\"" + firstCode + "\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.name").value("First Person"));
        login(email, "First@1234");
        call(post("/api/auth/login"), null, "{\"email\":\"" + email + "\",\"password\":\"Second@1234\"}").andExpect(status().isBadRequest());

        // the other code died with the verification (unless both codes happen to be the same 6 digits)
        if (!secondCode.equals(firstCode)) {
            verify(email, secondCode, 400);
        }
    }

    @Test
    void aResentCodeKeepsTheRegisterDetails() throws Exception {
        String email = newEmail("resend");
        call(post("/api/auth/register"), null, registerForm("Resend Person", email, "Resend@1234")).andExpect(status().isOk());
        String firstCode = latestCode(email);
        twoMinutesLater(email);

        call(post("/api/auth/resend-code"), null, "{\"email\":\"" + email + "\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message", startsWith(AuthService.CODE_SENT_IF_WAITING)));
        OtpCode resent = otpCodeRepository.findFirstByEmailIgnoreCaseAndPurposeOrderByIdDesc(email, OtpService.VERIFY_EMAIL).orElseThrow();
        assertThat(resent.getPendingName()).isEqualTo("Resend Person");
        assertThat(resent.getPendingPasswordHash()).isNotBlank();

        // within the 60 seconds: still a wait
        call(post("/api/auth/resend-code"), null, "{\"email\":\"" + email + "\"}").andExpect(status().isTooManyRequests());

        verify(email, resent.getCode().equals(firstCode) ? firstCode : resent.getCode(), 200);
        login(email, "Resend@1234");
    }

    @Test
    void answersDoNotSayWhetherAnEmailHasAnAccount() throws Exception {
        String nobody = newEmail("nobody");
        String waiting = newEmail("waiting");
        call(post("/api/auth/register"), null, registerForm("Waiting Person", waiting, PASSWORD)).andExpect(status().isOk());

        // resend: unknown, already verified and really waiting all look the same
        call(post("/api/auth/resend-code"), null, "{\"email\":\"" + nobody + "\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value(AuthService.CODE_SENT_IF_WAITING));
        call(post("/api/auth/resend-code"), null, "{\"email\":\"suresh@gmail.com\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value(AuthService.CODE_SENT_IF_WAITING));
        // ...including the "wait 60 seconds" when asked twice
        call(post("/api/auth/resend-code"), null, "{\"email\":\"" + nobody + "\"}")
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.message", startsWith("Please wait ")));

        // forgot password: the same answer for nobody and for a real (not sample) account
        String real = newEmail("real");
        newUser("Real Person", real);
        call(post("/api/auth/forgot-password"), null, "{\"email\":\"" + newEmail("ghost") + "\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value(AuthService.RESET_SENT_IF_ACCOUNT));
        call(post("/api/auth/forgot-password"), null, "{\"email\":\"" + real + "\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value(AuthService.RESET_SENT_IF_ACCOUNT));

        // wrong code, no code, no account, already verified: one message
        for (String email : new String[] { nobody, waiting, "suresh@gmail.com" }) {
            String code = email.equals(waiting) && latestCode(waiting).equals("000000") ? "000001" : "000000";
            call(post("/api/auth/verify-email"), null, "{\"email\":\"" + email + "\",\"code\":\"" + code + "\"}")
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message").value(OtpService.WRONG_CODE));
        }
        call(post("/api/auth/reset-password"), null, "{\"email\":\"" + nobody + "\",\"code\":\"000000\",\"newPassword\":\"Brand@1234\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(OtpService.WRONG_CODE));
    }

    @Test
    void resetPasswordStillWorksWithItsCode() throws Exception {
        String email = newEmail("reset");
        newUser("Reset Person", email);
        call(post("/api/auth/forgot-password"), null, "{\"email\":\"" + email + "\"}").andExpect(status().isOk());
        String code = otpCodeRepository.findFirstByEmailIgnoreCaseAndPurposeOrderByIdDesc(email, OtpService.RESET_PASSWORD).orElseThrow().getCode();

        call(post("/api/auth/reset-password"), null, "{\"email\":\"" + email + "\",\"code\":\"" + code + "\",\"newPassword\":\"Brand@1234\"}")
                .andExpect(status().isOk());
        login(email, "Brand@1234");
    }

    @Test
    void registerAndContactLimitsCannotBeSkippedWithAFakeForwardedHeader() throws Exception {
        // 10 sign-ups an hour from one place, whatever X-Forwarded-For the caller writes
        for (int i = 0; i < 10; i++) {
            mvc.perform(post("/api/auth/register").header("X-Forwarded-For", "203.0.113." + i)
                            .contentType(MediaType.APPLICATION_JSON).content(registerForm("Bulk Person", newEmail("bulk"), PASSWORD)))
                    .andExpect(status().isOk());
        }
        mvc.perform(post("/api/auth/register").header("X-Forwarded-For", "203.0.113.99")
                        .contentType(MediaType.APPLICATION_JSON).content(registerForm("Bulk Person", newEmail("bulk"), PASSWORD)))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.message").value("Too many tries. Please wait a few minutes."));

        String contact = "{\"name\":\"Ravi\",\"email\":\"ravi@example.com\",\"subject\":\"Hello\",\"message\":\"Just saying hello to you\"}";
        for (int i = 0; i < 5; i++) {
            mvc.perform(post("/api/contact").header("X-Forwarded-For", "198.51.100." + i)
                    .contentType(MediaType.APPLICATION_JSON).content(contact)).andExpect(status().isOk());
        }
        mvc.perform(post("/api/contact").header("X-Forwarded-For", "198.51.100.77")
                .contentType(MediaType.APPLICATION_JSON).content(contact)).andExpect(status().isTooManyRequests());

        // login: 10 wrong tries a minute for one email, however the header changes
        String wrong = "{\"email\":\"karan@gmail.com\",\"password\":\"Wrong@123\"}";
        for (int i = 0; i < 10; i++) {
            mvc.perform(post("/api/auth/login").header("X-Forwarded-For", "192.0.2." + i)
                    .contentType(MediaType.APPLICATION_JSON).content(wrong)).andExpect(status().isBadRequest());
        }
        mvc.perform(post("/api/auth/login").header("X-Forwarded-For", "192.0.2.200")
                .contentType(MediaType.APPLICATION_JSON).content(wrong)).andExpect(status().isTooManyRequests());
    }

    @Test
    void realIndianNamesAndCitiesAreAccepted() throws Exception {
        String form = "{\"name\":\"%s\",\"email\":\"%s\",\"password\":\"Test@1234\",\"phone\":\"9876543210\",\"city\":\"%s\"}";
        for (String[] nameCity : new String[][] {
                { "अमित पाटील", "पुणे" }, { "D'Souza", "Vasco-da-Gama" }, { "Anne-Marie O\u2019Neil", "St. Thomas Mount" }, { "தமிழ் செல்வன்", "சென்னை" } }) {
            rateLimiter.reset();
            call(post("/api/auth/register"), null, String.format(form, nameCity[0], newEmail("name"), nameCity[1])).andExpect(status().isOk());
        }
        for (String bad : new String[] { "Amit1", "A", "<b>Amit</b>", " Amit", "Amit@Home" }) {
            call(post("/api/auth/register"), null, String.format(form, bad, newEmail("bad"), "Pune"))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors.name").isNotEmpty());
        }
        call(post("/api/auth/register"), null, String.format(form, "Amit", newEmail("bad"), "Pune 411001"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.city").isNotEmpty());
    }

    @Test
    void theCleanUpRemovesSignUpsThatWereNeverVerifiedForADay() throws Exception {
        String old = newEmail("old");
        String fresh = newEmail("fresh");
        call(post("/api/auth/register"), null, registerForm("Old Signup", old, PASSWORD)).andExpect(status().isOk());
        call(post("/api/auth/register"), null, registerForm("Fresh Signup", fresh, PASSWORD)).andExpect(status().isOk());

        // "old" registered two days ago and its code is as old
        User u = userRepository.findByEmailIgnoreCase(old).orElseThrow();
        u.setCreatedAt(LocalDateTime.now().minusDays(2));
        userRepository.save(u);
        for (OtpCode otp : otpCodeRepository.findAll()) {
            if (otp.getEmail().equals(old)) {
                otp.setCreatedAt(LocalDateTime.now().minusDays(2));
                otpCodeRepository.save(otp);
            }
        }
        long verifiedBefore = userRepository.findAll().stream().filter(User::isVerified).count();

        cleanupJob.clean();

        assertThat(userRepository.findByEmailIgnoreCase(old)).isEmpty();
        assertThat(otpCodeRepository.findAll()).noneMatch(o -> o.getEmail().equals(old));
        assertThat(userRepository.findByEmailIgnoreCase(fresh)).isPresent();
        assertThat(userRepository.findAll().stream().filter(User::isVerified).count()).isEqualTo(verifiedBefore);

        // the email is free again
        rateLimiter.reset();
        call(post("/api/auth/register"), null, registerForm("Real Owner", old, PASSWORD)).andExpect(status().isOk());
    }
}
