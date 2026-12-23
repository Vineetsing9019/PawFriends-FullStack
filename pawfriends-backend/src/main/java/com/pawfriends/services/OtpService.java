package com.pawfriends.services;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.pawfriends.config.RateLimiter;
import com.pawfriends.models.OtpCode;
import com.pawfriends.repositories.OtpCodeRepository;

// Makes a 6-digit code, emails it, and checks it later
@Service
public class OtpService {

    public static final String VERIFY_EMAIL = "VERIFY_EMAIL";
    public static final String RESET_PASSWORD = "RESET_PASSWORD";

    private static final Logger log = LoggerFactory.getLogger(OtpService.class);

    private final SecureRandom random = new SecureRandom();

    @Autowired
    private OtpCodeRepository otpCodeRepository;

    @Autowired
    private EmailService emailService;

    @Autowired
    private RateLimiter rateLimiter;

    @Value("${app.otp.valid-minutes}")
    private int validMinutes;

    @Value("${app.otp.resend-seconds}")
    private int resendSeconds;

    // Online demo only (app.demo.show-code=true): the free host cannot send email, so the
    // email-verification code is shown on screen. Never a password reset code: showing that
    // would let anyone reset anyone's password (even the admin's).
    @Value("${app.demo.show-code:false}")
    private boolean showCodeOnScreen;

    // false in the online demo: a reset code could not reach its owner, so reset is off
    public boolean passwordResetAvailable() {
        return emailService.isConfigured() || !showCodeOnScreen;
    }

    // Sends the code. Returns extra text for the screen: empty, or (VERIFY_EMAIL only) the code in the online demo
    public String sendCode(String email, String name, String purpose) {

        if (RESET_PASSWORD.equals(purpose) && !passwordResetAvailable()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Password reset is off in the online demo. Use the demo accounts.");
        }

        // stop people from asking for codes again and again
        otpCodeRepository.findFirstByEmailIgnoreCaseAndPurposeOrderByIdDesc(email, purpose).ifPresent(last -> {
            long seconds = Duration.between(last.getCreatedAt(), LocalDateTime.now()).getSeconds();
            if (seconds < resendSeconds) {
                throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                        "Please wait " + (resendSeconds - seconds) + " seconds before asking for a new code");
            }
        });
        rateLimiter.check("otp-send:" + email, 5, 3600);          // at most 5 codes per email per hour

        String code = String.format("%06d", random.nextInt(1_000_000));   // 000000 to 999999

        OtpCode otp = new OtpCode();
        otp.setEmail(email.toLowerCase());
        otp.setCode(code);
        otp.setPurpose(purpose);
        otp.setExpiresAt(LocalDateTime.now().plusMinutes(validMinutes));
        otpCodeRepository.save(otp);

        String why = VERIFY_EMAIL.equals(purpose) ? "verify your email" : "reset your password";
        String subject = VERIFY_EMAIL.equals(purpose) ? "Your Paw Friends verification code" : "Your Paw Friends password reset code";

        String body = "<p>Hi " + EmailService.esc(name) + ",</p>"
                + "<p>Use this code to " + why + ":</p>"
                + "<p style='font-size:32px;font-weight:bold;letter-spacing:8px;color:#0d6efd;margin:16px 0'>" + code + "</p>"
                + "<p>The code is valid for " + validMinutes + " minutes. Do not share it with anyone.</p>"
                + "<p>If you did not ask for this, you can ignore this email.</p>";

        if (!emailService.isConfigured() && !showCodeOnScreen) {
            // local run without Gmail: the developer reads the code in the server log
            log.info("OTP for {} ({}): {}", email, purpose, code);
        }
        try {
            emailService.send(email, subject, code + " is your code", body);
        } catch (RuntimeException e) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, e.getMessage());
        }
        if (showCodeOnScreen && !emailService.isConfigured() && VERIFY_EMAIL.equals(purpose)) {
            return " (Online demo: email is off here, your code is " + code + ")";
        }
        return "";
    }

    // throws an error if the code is wrong, used or expired
    public void checkCode(String email, String purpose, String code) {
        rateLimiter.check("otp-check:" + email, 10, 3600);        // at most 10 tries per email per hour

        OtpCode otp = otpCodeRepository.findFirstByEmailIgnoreCaseAndPurposeOrderByIdDesc(email, purpose)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "No code found. Please ask for a new code."));

        if (otp.isUsed()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This code was already used. Please ask for a new code.");
        }
        if (otp.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This code has expired. Please ask for a new code.");
        }
        if (otp.getAttempts() >= 5) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Too many wrong tries. Please ask for a new code.");
        }
        if (!otp.getCode().equals(code.trim())) {
            otp.setAttempts(otp.getAttempts() + 1);
            otpCodeRepository.save(otp);
            int left = 5 - otp.getAttempts();
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Wrong code. " + left + " tries left.");
        }

        otp.setUsed(true);
        otpCodeRepository.save(otp);
    }
}
