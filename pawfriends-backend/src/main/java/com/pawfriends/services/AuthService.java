package com.pawfriends.services;

import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.pawfriends.config.JwtTokenUtil;
import com.pawfriends.config.NotVerifiedException;
import com.pawfriends.dto.Forms.ChangePasswordForm;
import com.pawfriends.dto.Forms.LoginForm;
import com.pawfriends.dto.Forms.ProfileForm;
import com.pawfriends.dto.Forms.RegisterForm;
import com.pawfriends.dto.Forms.ResetPasswordForm;
import com.pawfriends.models.User;
import com.pawfriends.repositories.UserRepository;

// Register, email OTP, login, forgot password, profile
@Service
public class AuthService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtTokenUtil jwtTokenUtil;

    @Autowired
    private OtpService otpService;

    @Autowired
    private EmailService emailService;

    @Autowired
    private NotificationService notificationService;

    // Step 1 of register: save the user (not verified) and email the OTP
    public String register(RegisterForm form) {
        String email = form.email().trim().toLowerCase();

        User existing = userRepository.findByEmailIgnoreCase(email).orElse(null);
        if (existing != null && existing.isVerified()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This email is already registered. Please login.");
        }

        // not verified yet (or never finished): overwrite the details and send a fresh code
        User user = existing != null ? existing : new User();
        user.setName(form.name().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(form.password()));
        user.setPhone(form.phone());
        user.setCity(form.city().trim());
        user.setRole("ROLE_USER");
        user.setVerified(false);
        userRepository.save(user);

        String demo = otpService.sendCode(email, user.getName(), OtpService.VERIFY_EMAIL);
        return "We sent a 6-digit code to " + email + ". Enter it to finish your registration." + demo;
    }

    // Step 2 of register: check the OTP, mark verified, log in
    public Map<String, Object> verifyEmail(String email, String code) {
        User user = findUser(email);
        if (user.isVerified()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This email is already verified. Please login.");
        }
        otpService.checkCode(email, OtpService.VERIFY_EMAIL, code);

        user.setVerified(true);
        userRepository.save(user);

        emailService.sendToUser(user, "Welcome to Paw Friends", "Welcome, " + user.getName() + "!",
                "<p>Your email is verified and your account is ready.</p>"
                + "<p>Browse the pets waiting for a home and send an adoption request. Adoption is always free.</p>"
                + "<p><a href='" + emailService.link("/pets") + "' style='background:#0d6efd;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none'>See the pets</a></p>");
        notificationService.notify(user, "Welcome to Paw Friends! Your email is verified.", "/pets");

        return loginResponse(user);
    }

    public String resendCode(String email, String purpose) {
        User user = findUser(email);
        if (OtpService.VERIFY_EMAIL.equals(purpose) && user.isVerified()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This email is already verified. Please login.");
        }
        String demo = otpService.sendCode(user.getEmail(), user.getName(), purpose);
        return "A new code was sent to " + user.getEmail() + demo;
    }

    public Map<String, Object> login(LoginForm form) {
        String email = form.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "No account with this email. Please register."));

        if (!passwordEncoder.matches(form.password(), user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Wrong password. Please try again.");
        }
        if (!user.isActive()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Your account is blocked. Please contact us.");
        }
        if (!user.isVerified()) {
            String demo = otpService.sendCode(user.getEmail(), user.getName(), OtpService.VERIFY_EMAIL);
            throw new NotVerifiedException(user.getEmail(), "Your email is not verified yet. We sent you a new code." + demo);
        }
        return loginResponse(user);
    }

    // Forgot password step 1: email a reset code
    public String forgotPassword(String email) {
        User user = userRepository.findByEmailIgnoreCase(email.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "No account with this email."));
        String demo = otpService.sendCode(user.getEmail(), user.getName(), OtpService.RESET_PASSWORD);
        return "We sent a reset code to " + user.getEmail() + demo;
    }

    // Forgot password step 2: check the code and set the new password
    public String resetPassword(ResetPasswordForm form) {
        User user = findUser(form.email());
        otpService.checkCode(user.getEmail(), OtpService.RESET_PASSWORD, form.code());
        user.setPassword(passwordEncoder.encode(form.newPassword()));
        user.setVerified(true);   // they proved they own the email
        userRepository.save(user);

        emailService.sendToUser(user, "Your Paw Friends password was changed", "Password changed",
                "<p>Hi " + user.getName() + ", your password was just changed.</p>"
                + "<p>If this was not you, please reset it again right away.</p>");
        return "Password changed. Please login with your new password.";
    }

    public String changePassword(String email, ChangePasswordForm form) {
        User user = findUser(email);
        if (!passwordEncoder.matches(form.oldPassword(), user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Your current password is wrong.");
        }
        if (form.oldPassword().equals(form.newPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The new password must be different from the current one.");
        }
        user.setPassword(passwordEncoder.encode(form.newPassword()));
        userRepository.save(user);
        return "Password changed.";
    }

    public User updateProfile(String email, ProfileForm form) {
        User user = findUser(email);
        user.setName(form.name().trim());
        user.setPhone(form.phone());
        user.setCity(form.city());
        user.setAddress(form.address());
        return userRepository.save(user);
    }

    public User findUser(String email) {
        return userRepository.findByEmailIgnoreCase(email.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No account with this email."));
    }

    // what React gets after a good login: the token + the user
    public Map<String, Object> loginResponse(User user) {
        return Map.of("token", jwtTokenUtil.generateToken(user), "user", user);
    }
}
