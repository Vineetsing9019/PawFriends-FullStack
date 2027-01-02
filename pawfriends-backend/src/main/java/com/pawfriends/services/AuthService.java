package com.pawfriends.services;

import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.pawfriends.config.JwtTokenUtil;
import com.pawfriends.config.NotVerifiedException;
import com.pawfriends.dto.Forms.ChangePasswordForm;
import com.pawfriends.dto.Forms.LoginForm;
import com.pawfriends.dto.Forms.ProfileForm;
import com.pawfriends.dto.Forms.RegisterForm;
import com.pawfriends.dto.Forms.ResetPasswordForm;
import com.pawfriends.models.OtpCode;
import com.pawfriends.models.User;
import com.pawfriends.repositories.AdoptionRequestRepository;
import com.pawfriends.repositories.FavoriteRepository;
import com.pawfriends.repositories.NotificationRepository;
import com.pawfriends.repositories.OtpCodeRepository;
import com.pawfriends.repositories.PetRepository;
import com.pawfriends.repositories.StoryRepository;
import com.pawfriends.repositories.UserRepository;

// Register, email OTP, login, forgot password, profile
@Service
public class AuthService {

    public static final String DEMO_PASSWORD_LOCKED =
            "The demo accounts' passwords can't be changed, so everyone can try them. Register your own account to try this.";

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

    // repositories used only when a member deletes their account (remove everything tied to them)
    @Autowired
    private AdoptionRequestRepository adoptionRequestRepository;

    @Autowired
    private FavoriteRepository favoriteRepository;

    @Autowired
    private StoryRepository storyRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private PetRepository petRepository;

    @Autowired
    private OtpCodeRepository otpCodeRepository;

    public static final String CODE_SENT_IF_WAITING = "If this email is waiting for a code, we sent a new one.";
    public static final String RESET_SENT_IF_ACCOUNT = "If this email has an account, we sent a reset code to it.";

    // a real BCrypt hash of a random text: login checks it when the email is unknown, so "no such
    // email" takes as long as "wrong password" and the timing does not show which emails exist
    private String dummyHash;

    // Step 1 of register: save the user (not verified) and email the OTP.
    // The name and password typed here are kept on the CODE's row (OtpCode.pending...), and are put on
    // the account only when that exact code is entered. So if a stranger registers your email first,
    // the code sent for YOUR form still sets YOUR password, and theirs is thrown away.
    public String register(RegisterForm form) {
        String email = form.email().trim().toLowerCase();

        User existing = userRepository.findByEmailIgnoreCase(email).orElse(null);
        if (existing != null && existing.isVerified()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This email is already registered. Please log in.");
        }

        OtpService.Pending pending = new OtpService.Pending(form.name().trim(), passwordEncoder.encode(form.password()),
                form.phone(), form.city().trim());

        if (existing == null) {
            User user = new User();
            user.setName(pending.name());
            user.setEmail(email);
            user.setPassword(pending.passwordHash());
            user.setPhone(pending.phone());
            user.setCity(pending.city());
            user.setRole("ROLE_USER");
            user.setVerified(false);
            userRepository.save(user);
        }
        // an email that is still waiting: its row is left alone; this form's details travel with this code only

        String demo = otpService.sendCode(email, pending.name(), OtpService.VERIFY_EMAIL, pending);
        return "We sent a 6-digit code to " + email + ". Enter it to finish your registration." + demo;
    }

    // Step 2 of register: check the OTP, put that code's name and password on the account, mark verified, log in
    // (no @Transactional: a wrong code must still save its "wrong tries" count)
    public Map<String, Object> verifyEmail(String email, String code) {
        OtpCode otp = otpService.checkCode(email, OtpService.VERIFY_EMAIL, code);
        User user = userRepository.findByEmailIgnoreCase(email.trim()).orElse(null);
        if (user == null || user.isVerified()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, OtpService.WRONG_CODE);
        }
        if (otp.getPendingPasswordHash() != null) {
            user.setName(otp.getPendingName());
            user.setPassword(otp.getPendingPasswordHash());
            user.setPhone(otp.getPendingPhone());
            user.setCity(otp.getPendingCity());
        }
        user.setVerified(true);
        userRepository.save(user);

        emailService.sendToUser(user, "Welcome to Animal Haven", "Welcome, " + EmailService.esc(user.getName()) + "!",
                "<p>Your email is verified and your account is ready.</p>"
                + "<p>Browse the pets waiting for a home and send an adoption request. Adoption is always free.</p>"
                + "<p><a href='" + emailService.link("/pets") + "' style='background:#0d6efd;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none'>See the pets</a></p>");
        notificationService.notify(user, "Welcome to Animal Haven! Your email is verified.", "/pets");

        return loginResponse(user);
    }

    // The answer is the same for an unknown email and for one that is already verified,
    // so this cannot be used to find out who has an account.
    public String resendCode(String email, String purpose) {
        User user = userRepository.findByEmailIgnoreCase(email.trim()).orElse(null);
        if (user == null || (OtpService.VERIFY_EMAIL.equals(purpose) && user.isVerified())) {
            otpService.pretendSend(email, purpose);
            return CODE_SENT_IF_WAITING;
        }
        String demo = otpService.sendCode(user.getEmail(), user.getName(), purpose, pendingFor(user));
        return CODE_SENT_IF_WAITING + demo;
    }

    // a re-sent code carries the same register details as the newest code before it
    private OtpService.Pending pendingFor(User user) {
        OtpCode last = otpService.latest(user.getEmail(), OtpService.VERIFY_EMAIL);
        if (last != null && last.getPendingPasswordHash() != null) {
            return new OtpService.Pending(last.getPendingName(), last.getPendingPasswordHash(), last.getPendingPhone(), last.getPendingCity());
        }
        return null;
    }

    public Map<String, Object> login(LoginForm form) {
        String email = form.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(email).orElse(null);
        if (user == null) {
            passwordEncoder.matches(form.password(), dummyHash());      // same work as a real check
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Wrong email or password.");
        }

        if (!passwordEncoder.matches(form.password(), user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Wrong email or password.");
        }
        if (!user.isActive()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Your account is blocked. Please contact us.");
        }
        if (!user.isVerified()) {
            // they know the password on the row, so the new code keeps exactly that name and password
            OtpService.Pending same = new OtpService.Pending(user.getName(), user.getPassword(), user.getPhone(), user.getCity());
            String demo = otpService.sendCode(user.getEmail(), user.getName(), OtpService.VERIFY_EMAIL, same);
            throw new NotVerifiedException(user.getEmail(), "Your email is not verified yet. We sent you a new code." + demo);
        }
        return loginResponse(user);
    }

    private String dummyHash() {
        if (dummyHash == null) {
            dummyHash = passwordEncoder.encode(java.util.UUID.randomUUID().toString());
        }
        return dummyHash;
    }

    // Forgot password step 1: email a reset code. An unknown email gets the same answer as a real one.
    public String forgotPassword(String email) {
        if (!otpService.passwordResetAvailable()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Password reset is off in the online demo. Use the demo accounts.");
        }
        User user = userRepository.findByEmailIgnoreCase(email.trim()).orElse(null);
        if (user == null) {
            otpService.pretendSend(email, OtpService.RESET_PASSWORD);
            return RESET_SENT_IF_ACCOUNT;
        }
        if (user.isDemoAccount()) {
            // the sample accounts are public anyway (they are listed on the login page)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, DEMO_PASSWORD_LOCKED);
        }
        otpService.sendCode(user.getEmail(), user.getName(), OtpService.RESET_PASSWORD);
        return RESET_SENT_IF_ACCOUNT;
    }

    // Forgot password step 2: check the code and set the new password
    // (no @Transactional: a wrong code must still save its "wrong tries" count)
    public String resetPassword(ResetPasswordForm form) {
        otpService.checkCode(form.email(), OtpService.RESET_PASSWORD, form.code());
        User user = userRepository.findByEmailIgnoreCase(form.email().trim()).orElse(null);
        if (user == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, OtpService.WRONG_CODE);
        }
        if (user.isDemoAccount()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, DEMO_PASSWORD_LOCKED);
        }
        user.setPassword(passwordEncoder.encode(form.newPassword()));
        user.setVerified(true);   // they proved they own the email
        user.setTokenVersion(user.getTokenVersion() + 1);     // log out every device
        userRepository.save(user);

        emailService.sendToUser(user, "Your Animal Haven password was changed", "Password changed",
                "<p>Hi " + EmailService.esc(user.getName()) + ", your password was just changed.</p>"
                + "<p>If this was not you, please reset it again right away.</p>");
        return "Password changed. Please log in with your new password.";
    }

    // returns { message, token }: older tokens (other devices) stop working, the new token keeps this device logged in
    @Transactional
    public Map<String, Object> changePassword(String email, ChangePasswordForm form) {
        User user = findUser(email);
        if (user.isDemoAccount()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, DEMO_PASSWORD_LOCKED);
        }
        if (!passwordEncoder.matches(form.oldPassword(), user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Your current password is wrong.");
        }
        if (form.oldPassword().equals(form.newPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The new password must be different from the current one.");
        }
        user.setPassword(passwordEncoder.encode(form.newPassword()));
        user.setTokenVersion(user.getTokenVersion() + 1);
        userRepository.save(user);
        return Map.of("message", "Password changed. You are logged out on your other devices.",
                "token", jwtTokenUtil.generateToken(user));
    }

    // "Log out everywhere": every token made so far stops working
    @Transactional
    public String logoutAll(String email) {
        User user = findUser(email);
        user.setTokenVersion(user.getTokenVersion() + 1);
        userRepository.save(user);
        return "You are logged out on every device.";
    }

    // Delete my account: check the password, then remove everything that points at this person or at
    // the pets they listed, and finally the account itself. One transaction: all of it, or none of it.
    // Shelter pets they had adopted are kept (they are the shelter's), but lose the link to this person.
    @Transactional
    public void deleteAccount(String email, String password) {
        User user = findUser(email);
        if (user.isDemoAccount()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "The demo accounts are shared with everyone and cannot be deleted. Register your own account to try this.");
        }
        if ("ROLE_ADMIN".equals(user.getRole())) {
            // the shelter would be left with nobody to run it
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "An admin account cannot be deleted here.");
        }
        if (!passwordEncoder.matches(password, user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Your password is wrong.");
        }
        adoptionRequestRepository.deleteForUserAndTheirPets(user);   // requests: theirs, and any on their listings
        favoriteRepository.deleteForUserAndTheirPets(user);          // favourites: theirs, and any on their listings
        storyRepository.deleteForUserAndTheirPets(user);             // stories: theirs, and any on their listings
        notificationRepository.deleteAllOf(user);                    // their notifications
        petRepository.clearAdoptedBy(user);                          // shelter pets they adopted: keep, unlink
        petRepository.deletePostedBy(user);                          // their own listings: remove
        otpCodeRepository.deleteByEmail(user.getEmail());            // any codes ever sent to their email
        userRepository.delete(user);                                 // the account last of all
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
