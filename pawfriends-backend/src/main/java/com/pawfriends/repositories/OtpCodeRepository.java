package com.pawfriends.repositories;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import com.pawfriends.models.OtpCode;

public interface OtpCodeRepository extends JpaRepository<OtpCode, Integer> {

    // the newest code for this email and purpose
    Optional<OtpCode> findFirstByEmailIgnoreCaseAndPurposeOrderByIdDesc(String email, String purpose);

    // every code that can still be entered: not used, not expired (emails are saved in small letters)
    List<OtpCode> findByEmailAndPurposeAndUsedFalseAndExpiresAtAfterOrderByIdDesc(String email, String purpose, LocalDateTime now);

    // after a good code: the other codes for this email stop working
    @Transactional
    @Modifying
    @Query("update OtpCode o set o.used = true where o.email = :email and o.purpose = :purpose and o.used = false")
    int markAllUsed(@Param("email") String email, @Param("purpose") String purpose);

    // housekeeping: codes live 10 minutes, so anything older than a day is only clutter
    @Modifying
    @Query("delete from OtpCode o where o.createdAt < :before")
    int deleteCreatedBefore(@Param("before") LocalDateTime before);

    // Deleting an account: remove every code that was sent to this email (stored in small letters)
    @Modifying
    @Query("delete from OtpCode o where o.email = :email")
    int deleteByEmail(@Param("email") String email);
}
