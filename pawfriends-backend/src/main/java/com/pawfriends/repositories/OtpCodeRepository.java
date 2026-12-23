package com.pawfriends.repositories;

import java.time.LocalDateTime;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.pawfriends.models.OtpCode;

public interface OtpCodeRepository extends JpaRepository<OtpCode, Integer> {

    // the newest code for this email and purpose
    Optional<OtpCode> findFirstByEmailIgnoreCaseAndPurposeOrderByIdDesc(String email, String purpose);

    // housekeeping: codes live 10 minutes, so anything older than a day is only clutter
    @Modifying
    @Query("delete from OtpCode o where o.createdAt < :before")
    int deleteCreatedBefore(@Param("before") LocalDateTime before);
}
