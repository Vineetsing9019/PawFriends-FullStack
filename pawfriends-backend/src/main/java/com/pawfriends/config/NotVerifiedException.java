package com.pawfriends.config;

// Thrown at login when the email is not verified yet. React then opens the "Enter OTP" page.
public class NotVerifiedException extends RuntimeException {

    private final String email;

    public NotVerifiedException(String email, String message) {
        super(message);
        this.email = email;
    }

    public String getEmail() {
        return email;
    }
}
