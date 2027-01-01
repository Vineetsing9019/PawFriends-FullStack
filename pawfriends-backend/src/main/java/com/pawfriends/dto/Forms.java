package com.pawfriends.dto;

import java.time.LocalDateTime;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

// All the form data React sends, in one file.
// A "record" is a small class with fields, a constructor and getters made for us.
// @Valid in the controller checks these rules; a wrong value returns 400 with the message below.
// The React forms use the same rules (src/rules.js), so the user sees the error before sending.
public class Forms {

    // ---- the rules, written once and used in many forms ----
    // letters of any language (Amit, D'Souza, Anne-Marie, अमित), spaces, dots, ' and -, 2 to 40 characters
    // \p{L} = any letter, \p{M} = the marks Indian scripts put on letters. React uses the same pattern (src/rules.js).
    public static final String NAME = "^[\\p{L}\\p{M}][\\p{L}\\p{M} .'\u2019-]{1,39}$";
    // something@something.domain
    public static final String EMAIL = "^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$";
    // 8 to 20 characters with a capital letter, a small letter, a number and a symbol
    public static final String PASSWORD = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,20}$";
    // Indian mobile: 10 digits starting with 6-9
    public static final String PHONE = "^[6-9][0-9]{9}$";
    // the same letters as a name, 2 to 30 characters (Pune, पुणे, St. Thomas Mount)
    public static final String CITY = "^[\\p{L}\\p{M}][\\p{L}\\p{M} .'\u2019-]{1,29}$";
    // the 6-digit OTP
    public static final String OTP = "^\\d{6}$";
    // pet age like "2 years" or "5 months"
    public static final String AGE = "^([1-9]|[1-2][0-9]) (year|years|month|months)$";

    public static final String NAME_MSG = "Name: use only letters, spaces, dots, ' and - (2 to 40)";
    public static final String EMAIL_MSG = "Please enter a valid email, like name@gmail.com";
    public static final String PASSWORD_MSG = "Password: 8 to 20 characters with a capital letter, a small letter, a number and a symbol (like Vineet@123)";
    public static final String PHONE_MSG = "Please enter a valid 10-digit mobile number starting with 6, 7, 8 or 9";
    public static final String CITY_MSG = "City: use only letters, spaces, dots, ' and - (2 to 30)";
    public static final String OTP_MSG = "The code has 6 digits";

    public record RegisterForm(
            @NotBlank(message = "Please enter your name") @Pattern(regexp = NAME, message = NAME_MSG) String name,
            @NotBlank(message = "Please enter your email") @Size(max = 80, message = "Email is too long") @Email(message = EMAIL_MSG) @Pattern(regexp = EMAIL, message = EMAIL_MSG) String email,
            @NotBlank(message = "Please enter a password") @Pattern(regexp = PASSWORD, message = PASSWORD_MSG) String password,
            @NotBlank(message = "Please enter your phone number") @Pattern(regexp = PHONE, message = PHONE_MSG) String phone,
            @NotBlank(message = "Please enter your city") @Pattern(regexp = CITY, message = CITY_MSG) String city) {
    }

    // login only checks that both are filled: old accounts may have older passwords
    public record LoginForm(
            @NotBlank(message = "Please enter your email") @Pattern(regexp = EMAIL, message = EMAIL_MSG) String email,
            @NotBlank(message = "Please enter your password") String password) {
    }

    public record EmailForm(
            @NotBlank(message = "Please enter your email") @Pattern(regexp = EMAIL, message = EMAIL_MSG) String email) {
    }

    public record OtpForm(
            @NotBlank(message = "Please enter your email") @Pattern(regexp = EMAIL, message = EMAIL_MSG) String email,
            @NotBlank(message = "Please enter the 6-digit code") @Pattern(regexp = OTP, message = OTP_MSG) String code) {
    }

    public record ResetPasswordForm(
            @NotBlank(message = "Please enter your email") @Pattern(regexp = EMAIL, message = EMAIL_MSG) String email,
            @NotBlank(message = "Please enter the 6-digit code") @Pattern(regexp = OTP, message = OTP_MSG) String code,
            @NotBlank(message = "Please enter a new password") @Pattern(regexp = PASSWORD, message = PASSWORD_MSG) String newPassword) {
    }

    public record ChangePasswordForm(
            @NotBlank(message = "Please enter your current password") String oldPassword,
            @NotBlank(message = "Please enter a new password") @Pattern(regexp = PASSWORD, message = PASSWORD_MSG) String newPassword) {
    }

    // Delete my account: the current password confirms it really is the owner
    public record DeleteAccountForm(
            @NotBlank(message = "Please enter your password to confirm") String password) {
    }

    public record ProfileForm(
            @NotBlank(message = "Please enter your name") @Pattern(regexp = NAME, message = NAME_MSG) String name,
            @NotBlank(message = "Please enter your phone number") @Pattern(regexp = PHONE, message = PHONE_MSG) String phone,
            @NotBlank(message = "Please enter your city") @Pattern(regexp = CITY, message = CITY_MSG) String city,
            @Size(max = 200, message = "Address: please keep it under 200 characters") String address) {
    }

    public record PetForm(
            @NotBlank(message = "Please enter the pet's name") @Pattern(regexp = NAME, message = NAME_MSG) String name,
            @Size(max = 40, message = "Breed: please keep it under 40 characters") String breed,
            @NotBlank(message = "Please enter the age") @Pattern(regexp = AGE, message = "Age: write it like \"2 years\" or \"5 months\"") String age,
            @NotBlank(message = "Please choose the gender") @Pattern(regexp = "Male|Female", message = "Gender must be Male or Female") String gender,
            @Pattern(regexp = "|Small|Medium|Large", message = "Size must be Small, Medium or Large") String size,
            @Size(max = 30, message = "Colour: please keep it under 30 characters") String color,
            Boolean vaccinated,
            Boolean neutered,
            @NotBlank(message = "Please enter the city") @Pattern(regexp = CITY, message = CITY_MSG) String city,
            @NotBlank(message = "Please write a short description") @Size(min = 10, max = 500, message = "Description: 10 to 500 characters") String description,
            @Size(max = 200, message = "Health notes: please keep it under 200 characters") String healthNotes,
            @Size(max = 300, message = "Photo link is too long")
            @Pattern(regexp = "|/uploads/[A-Za-z0-9._-]+|(/?images/)?[A-Za-z0-9_-]+\\.(jpg|jpeg|png|webp)|https://[^\\s<>]+", message = "Photo: please upload a JPG, PNG or WEBP photo") String imageUrl,
            @NotNull(message = "Please choose a category") @Positive(message = "Please choose a category") Integer categoryId,
            @Pattern(regexp = "|AVAILABLE|REVIEW|ADOPTED|REJECTED|WITHDRAWN", message = "Unknown status") String status) {
    }

    public record AdoptionForm(
            @NotNull(message = "Please choose a pet") @Positive(message = "Please choose a pet") Integer petId,
            @NotBlank(message = "Please tell us why you want to adopt") @Size(min = 10, max = 500, message = "Reason: 10 to 500 characters") String message,
            @NotBlank(message = "Please choose your home type") @Size(max = 40) String homeType,
            Boolean hasOtherPets,
            @NotBlank(message = "Please choose your experience") @Size(max = 40) String experience,
            @NotBlank(message = "Please enter your phone number") @Pattern(regexp = PHONE, message = PHONE_MSG) String phone,
            @NotBlank(message = "Please enter your address") @Size(min = 10, max = 200, message = "Address: 10 to 200 characters") String address) {
    }

    public record DecisionForm(
            @Size(max = 300, message = "Note: please keep it under 300 characters") String note) {
    }

    // admin books a meet-and-greet: PUT /api/admin/requests/{id}/visit
    public record VisitForm(
            @NotNull(message = "Please choose the visit date and time") @Future(message = "Please choose a visit time in the future") LocalDateTime visitDate,
            @NotBlank(message = "Please enter where the visit is") @Size(max = 150, message = "Place: please keep it under 150 characters") String visitPlace,
            @Size(max = 300, message = "Note: please keep it under 300 characters") String note) {
    }

    public record StoryForm(
            @NotNull(message = "Please choose your pet") @Positive(message = "Please choose your pet") Integer petId,
            @NotBlank(message = "Please write your story") @Size(min = 20, max = 1000, message = "Story: 20 to 1000 characters") String text) {
    }

    public record ContactForm(
            @NotBlank(message = "Please enter your name") @Pattern(regexp = NAME, message = NAME_MSG) String name,
            @NotBlank(message = "Please enter your email") @Pattern(regexp = EMAIL, message = EMAIL_MSG) String email,
            @NotBlank(message = "Please enter a subject") @Size(min = 3, max = 100, message = "Subject: 3 to 100 characters") String subject,
            @NotBlank(message = "Please write your message") @Size(min = 10, max = 1000, message = "Message: 10 to 1000 characters") String message) {
    }

    public record CategoryForm(
            @NotBlank(message = "Please enter the category name") @Pattern(regexp = "^[A-Za-z][A-Za-z ]{1,19}$", message = "Category name: only letters, 2 to 20") String name,
            @Size(max = 8, message = "Icon: one emoji") String icon,
            @Size(max = 100, message = "Description: please keep it under 100 characters") String description) {
    }
}
