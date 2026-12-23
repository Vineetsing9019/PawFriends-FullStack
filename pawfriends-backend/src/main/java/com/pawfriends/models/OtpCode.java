package com.pawfriends.models;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

// Table: otp_code (the 6-digit codes sent by email)
@Entity
// indexes: the columns the lists and counts filter on
@Table(name = "otp_code", indexes = {
        @Index(name = "idx_otp_email_purpose", columnList = "email, purpose") })
public class OtpCode {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    private String email;

    private String code;

    private String purpose;         // VERIFY_EMAIL or RESET_PASSWORD

    private LocalDateTime expiresAt;

    private boolean used;

    private int attempts;           // wrong tries (max 5)

    private LocalDateTime createdAt = LocalDateTime.now();

    // VERIFY_EMAIL only: the name, password (already hashed), phone and city typed in the register form
    // that asked for THIS code. They go onto the user only when this exact code is entered, so a stranger
    // who registers someone's email first cannot leave their own password on the account.
    @Column(length = 60)
    private String pendingName;

    @Column(length = 100)
    private String pendingPasswordHash;

    @Column(length = 20)
    private String pendingPhone;

    @Column(length = 60)
    private String pendingCity;

    public OtpCode() {
    }

    // ---- getters and setters ----

    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public String getPurpose() {
        return purpose;
    }

    public void setPurpose(String purpose) {
        this.purpose = purpose;
    }

    public LocalDateTime getExpiresAt() {
        return expiresAt;
    }

    public void setExpiresAt(LocalDateTime expiresAt) {
        this.expiresAt = expiresAt;
    }

    public boolean isUsed() {
        return used;
    }

    public void setUsed(boolean used) {
        this.used = used;
    }

    public int getAttempts() {
        return attempts;
    }

    public void setAttempts(int attempts) {
        this.attempts = attempts;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public String getPendingName() {
        return pendingName;
    }

    public void setPendingName(String pendingName) {
        this.pendingName = pendingName;
    }

    public String getPendingPasswordHash() {
        return pendingPasswordHash;
    }

    public void setPendingPasswordHash(String pendingPasswordHash) {
        this.pendingPasswordHash = pendingPasswordHash;
    }

    public String getPendingPhone() {
        return pendingPhone;
    }

    public void setPendingPhone(String pendingPhone) {
        this.pendingPhone = pendingPhone;
    }

    public String getPendingCity() {
        return pendingCity;
    }

    public void setPendingCity(String pendingCity) {
        this.pendingCity = pendingCity;
    }
}
