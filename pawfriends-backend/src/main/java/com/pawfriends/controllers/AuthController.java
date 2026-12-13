package com.pawfriends.controllers;

import java.security.Principal;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.pawfriends.dto.Forms.ChangePasswordForm;
import com.pawfriends.dto.Forms.EmailForm;
import com.pawfriends.dto.Forms.LoginForm;
import com.pawfriends.dto.Forms.OtpForm;
import com.pawfriends.dto.Forms.ProfileForm;
import com.pawfriends.dto.Forms.RegisterForm;
import com.pawfriends.dto.Forms.ResetPasswordForm;
import com.pawfriends.models.User;
import com.pawfriends.services.AuthService;
import com.pawfriends.services.OtpService;

import jakarta.validation.Valid;

// /api/auth/... : register, OTP, login, forgot password, profile
@RestController
@RequestMapping("/api")
public class AuthController {

    @Autowired
    private AuthService authService;

    @PostMapping("/auth/register")
    public Map<String, String> register(@Valid @RequestBody RegisterForm form) {
        return Map.of("message", authService.register(form), "email", form.email().trim().toLowerCase());
    }

    @PostMapping("/auth/verify-email")
    public Map<String, Object> verifyEmail(@Valid @RequestBody OtpForm form) {
        return authService.verifyEmail(form.email(), form.code());
    }

    @PostMapping("/auth/resend-code")
    public Map<String, String> resendCode(@Valid @RequestBody EmailForm form) {
        return Map.of("message", authService.resendCode(form.email(), OtpService.VERIFY_EMAIL));
    }

    @PostMapping("/auth/login")
    public Map<String, Object> login(@Valid @RequestBody LoginForm form) {
        return authService.login(form);
    }

    @PostMapping("/auth/forgot-password")
    public Map<String, String> forgotPassword(@Valid @RequestBody EmailForm form) {
        return Map.of("message", authService.forgotPassword(form.email()));
    }

    @PostMapping("/auth/reset-password")
    public Map<String, String> resetPassword(@Valid @RequestBody ResetPasswordForm form) {
        return Map.of("message", authService.resetPassword(form));
    }

    // ---- logged-in user ----

    @GetMapping("/me")
    public User me(Principal principal) {
        return authService.findUser(principal.getName());
    }

    @PutMapping("/me")
    public User updateProfile(@Valid @RequestBody ProfileForm form, Principal principal) {
        return authService.updateProfile(principal.getName(), form);
    }

    @PutMapping("/me/password")
    public Map<String, String> changePassword(@Valid @RequestBody ChangePasswordForm form, Principal principal) {
        return Map.of("message", authService.changePassword(principal.getName(), form));
    }

    @GetMapping("/ping")
    public ResponseEntity<String> ping() {
        return ResponseEntity.ok("Paw Friends API is running");
    }
}
