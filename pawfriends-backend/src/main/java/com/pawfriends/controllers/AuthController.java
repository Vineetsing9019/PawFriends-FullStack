package com.pawfriends.controllers;

import java.security.Principal;
import java.util.Map;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.pawfriends.config.ClientIp;
import com.pawfriends.config.RateLimiter;
import com.pawfriends.dto.Forms.ChangePasswordForm;
import com.pawfriends.dto.Forms.DeleteAccountForm;
import com.pawfriends.dto.Forms.EmailForm;
import com.pawfriends.dto.Forms.LoginForm;
import com.pawfriends.dto.Forms.OtpForm;
import com.pawfriends.dto.Forms.ProfileForm;
import com.pawfriends.dto.Forms.RegisterForm;
import com.pawfriends.dto.Forms.ResetPasswordForm;
import com.pawfriends.models.User;
import com.pawfriends.services.AuthService;
import com.pawfriends.services.OtpService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

// /api/auth/... : register, OTP, login, forgot password, profile
@Tag(name = "Auth", description = "Register with email OTP, login (JWT), forgot password, profile")
@RestController
@RequestMapping("/api")
public class AuthController {

    @Autowired
    private AuthService authService;

    @Autowired
    private RateLimiter rateLimiter;

    @Autowired
    private ClientIp clientIp;

    @Operation(summary = "Register and email a 6-digit OTP (max 10 an hour from one place)")
    @PostMapping("/auth/register")
    public Map<String, String> register(@Valid @RequestBody RegisterForm form, HttpServletRequest request) {
        rateLimiter.check("register:" + clientIp.of(request), 10, 3600);
        return Map.of("message", authService.register(form), "email", form.email().trim().toLowerCase());
    }

    @Operation(summary = "Verify the email with the OTP (returns a JWT)")
    @PostMapping("/auth/verify-email")
    public Map<String, Object> verifyEmail(@Valid @RequestBody OtpForm form) {
        return authService.verifyEmail(form.email(), form.code());
    }

    @Operation(summary = "Send a new verification code")
    @PostMapping("/auth/resend-code")
    public Map<String, String> resendCode(@Valid @RequestBody EmailForm form, HttpServletRequest request) {
        rateLimiter.check("resend:" + clientIp.of(request), 10, 3600);
        return Map.of("message", authService.resendCode(form.email(), OtpService.VERIFY_EMAIL));
    }

    @Operation(summary = "Log in and get a JWT token (max 10 tries a minute)")
    @PostMapping("/auth/login")
    public Map<String, Object> login(@Valid @RequestBody LoginForm form, HttpServletRequest request) {
        String ip = clientIp.of(request);
        rateLimiter.check("login:" + ip + ":" + form.email().trim(), 10, 60);
        rateLimiter.check("login-ip:" + ip, 60, 60);        // one place trying many different emails
        rateLimiter.check("login-email:" + form.email().trim().toLowerCase(), 20, 300);   // one email, whatever address it comes from
        return authService.login(form);
    }

    @Operation(summary = "Email a password reset code (off in the online demo)")
    @PostMapping("/auth/forgot-password")
    public Map<String, String> forgotPassword(@Valid @RequestBody EmailForm form, HttpServletRequest request) {
        rateLimiter.check("forgot:" + clientIp.of(request), 10, 3600);
        return Map.of("message", authService.forgotPassword(form.email()));
    }

    @Operation(summary = "Reset the password with the code")
    @PostMapping("/auth/reset-password")
    public Map<String, String> resetPassword(@Valid @RequestBody ResetPasswordForm form) {
        return Map.of("message", authService.resetPassword(form));
    }

    @Operation(summary = "Log out on every device (all tokens stop working)")
    @PostMapping("/auth/logout-all")
    public Map<String, String> logoutAll(Principal principal) {
        if (principal == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please log in first");
        }
        return Map.of("message", authService.logoutAll(principal.getName()));
    }

    // ---- logged-in user ----

    @Operation(summary = "My profile")
    @GetMapping("/me")
    public User me(Principal principal) {
        return authService.findUser(principal.getName());
    }

    @Operation(summary = "Update my profile")
    @PutMapping("/me")
    public User updateProfile(@Valid @RequestBody ProfileForm form, Principal principal) {
        return authService.updateProfile(principal.getName(), form);
    }

    @Operation(summary = "Change my password (returns a new token; older tokens stop working)")
    @PutMapping("/me/password")
    public Map<String, Object> changePassword(@Valid @RequestBody ChangePasswordForm form, Principal principal) {
        return authService.changePassword(principal.getName(), form);
    }

    @Operation(summary = "Delete my account and all my data (needs the current password)")
    @DeleteMapping("/me")
    public Map<String, String> deleteAccount(@Valid @RequestBody DeleteAccountForm form, Principal principal) {
        authService.deleteAccount(principal.getName(), form.password());
        return Map.of("message", "Your account and all your data have been deleted.");
    }

    @Operation(summary = "Health check")
    @GetMapping("/ping")
    public ResponseEntity<String> ping() {
        return ResponseEntity.ok("Animal Haven API is running");
    }
}
