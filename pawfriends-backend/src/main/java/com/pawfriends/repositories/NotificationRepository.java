package com.pawfriends.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.pawfriends.models.Notification;
import com.pawfriends.models.User;

public interface NotificationRepository extends JpaRepository<Notification, Integer> {

    List<Notification> findByUserOrderByIdDesc(User user);

    long countByUserAndSeenFalse(User user);
}
