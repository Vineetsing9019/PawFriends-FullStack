package com.pawfriends.repositories;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.pawfriends.models.Notification;
import com.pawfriends.models.User;

public interface NotificationRepository extends JpaRepository<Notification, Integer> {

    Page<Notification> findByUser(User user, Pageable pageable);

    long countByUserAndSeenFalse(User user);

    // the bell page shows the newest 100, so a very old account stays fast
    List<Notification> findTop100ByUserOrderByIdDesc(User user);

    // one UPDATE instead of loading and saving every row
    @Modifying
    @Query("update Notification n set n.seen = true where n.user = :user and n.seen = false")
    int markAllSeen(@Param("user") User user);

    @Modifying
    @Query("delete from Notification n where n.user = :user")
    int deleteAllOf(@Param("user") User user);

    // housekeeping: read notifications older than the given day
    @Modifying
    @Query("delete from Notification n where n.seen = true and n.createdAt < :before")
    int deleteSeenBefore(@Param("before") LocalDateTime before);
}
