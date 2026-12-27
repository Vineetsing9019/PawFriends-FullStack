package com.pawfriends.repositories;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.pawfriends.models.User;

import jakarta.persistence.LockModeType;

public interface UserRepository extends JpaRepository<User, Integer>, JpaSpecificationExecutor<User> {

    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    List<User> findByRole(String role);

    long countByRole(String role);

    // reads the user and locks the row until the transaction ends: two "send request" taps
    // from the same person are handled one after the other, so the checks cannot be skipped
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from User u where u.id = :id")
    Optional<User> lockById(@Param("id") Integer id);

    // housekeeping: people who registered but never entered a code, and have no code newer than "before".
    // They cannot log in, so they own nothing; the email becomes free again.
    @Modifying
    @Query("delete from User u where u.verified = false and u.createdAt < :before"
            + " and not exists (select o.id from OtpCode o where o.email = u.email and o.createdAt >= :before)")
    int deleteNeverVerifiedBefore(@Param("before") LocalDateTime before);
}
