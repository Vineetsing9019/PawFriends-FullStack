package com.pawfriends.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// All the form data React sends, in one file.
// A "record" is a small class with fields, a constructor and getters made for us.
public class Forms {

    public record RegisterForm(
            @NotBlank(message = "Please enter your name") String name,
            @NotBlank(message = "Please enter your email") @Email(message = "Please enter a valid email") String email,
            @NotBlank(message = "Please enter a password") @Size(min = 6, message = "Password must be at least 6 characters") String password,
            @NotBlank(message = "Please enter your phone number") @Pattern(regexp = "[6-9][0-9]{9}", message = "Please enter a valid 10-digit mobile number") String phone,
            @NotBlank(message = "Please enter your city") String city) {
    }

    public record LoginForm(
            @NotBlank(message = "Please enter your email") String email,
            @NotBlank(message = "Please enter your password") String password) {
    }

    public record EmailForm(
            @NotBlank(message = "Please enter your email") @Email(message = "Please enter a valid email") String email) {
    }

    public record OtpForm(
            @NotBlank(message = "Please enter your email") String email,
            @NotBlank(message = "Please enter the 6-digit code") String code) {
    }

    public record ResetPasswordForm(
            @NotBlank(message = "Please enter your email") String email,
            @NotBlank(message = "Please enter the 6-digit code") String code,
            @NotBlank(message = "Please enter a new password") @Size(min = 6, message = "Password must be at least 6 characters") String newPassword) {
    }

    public record ChangePasswordForm(
            @NotBlank(message = "Please enter your current password") String oldPassword,
            @NotBlank(message = "Please enter a new password") @Size(min = 6, message = "Password must be at least 6 characters") String newPassword) {
    }

    public record ProfileForm(
            @NotBlank(message = "Please enter your name") String name,
            @Pattern(regexp = "[6-9][0-9]{9}", message = "Please enter a valid 10-digit mobile number") String phone,
            String city,
            String address) {
    }

    public record PetForm(
            @NotBlank(message = "Please enter the pet's name") String name,
            String breed,
            @NotBlank(message = "Please enter the age") String age,
            @NotBlank(message = "Please choose the gender") String gender,
            String size,
            String color,
            Boolean vaccinated,
            Boolean neutered,
            @NotBlank(message = "Please enter the city") String city,
            @NotBlank(message = "Please write a short description") String description,
            String healthNotes,
            String imageUrl,
            @NotNull(message = "Please choose a category") Integer categoryId,
            String status) {
    }

    public record AdoptionForm(
            @NotNull Integer petId,
            @NotBlank(message = "Please tell us why you want to adopt") @Size(min = 10, message = "Please write at least 10 characters") String message,
            @NotBlank(message = "Please choose your home type") String homeType,
            Boolean hasOtherPets,
            @NotBlank(message = "Please choose your experience") String experience,
            @NotBlank(message = "Please enter your phone number") @Pattern(regexp = "[6-9][0-9]{9}", message = "Please enter a valid 10-digit mobile number") String phone,
            @NotBlank(message = "Please enter your address") String address) {
    }

    public record DecisionForm(String note) {
    }

    public record StoryForm(
            @NotNull Integer petId,
            @NotBlank(message = "Please write your story") @Size(min = 20, message = "Please write at least 20 characters") String text) {
    }

    public record ContactForm(
            @NotBlank(message = "Please enter your name") String name,
            @NotBlank(message = "Please enter your email") @Email(message = "Please enter a valid email") String email,
            @NotBlank(message = "Please enter a subject") String subject,
            @NotBlank(message = "Please write your message") String message) {
    }

    public record CategoryForm(
            @NotBlank(message = "Please enter the category name") String name,
            String icon,
            String description) {
    }
}
