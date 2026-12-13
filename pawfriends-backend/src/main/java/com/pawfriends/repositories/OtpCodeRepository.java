package com.pawfriends.repositories;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.pawfriends.models.OtpCode;

public interface OtpCodeRepository extends JpaRepository<OtpCode, Integer> {

    // the newest code for this email and purpose
    Optional<OtpCode> findFirstByEmailIgnoreCaseAndPurposeOrderByIdDesc(String email, String purpose);
}
