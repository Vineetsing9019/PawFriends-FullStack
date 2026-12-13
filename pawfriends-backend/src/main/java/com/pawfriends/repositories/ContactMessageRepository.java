package com.pawfriends.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.pawfriends.models.ContactMessage;

public interface ContactMessageRepository extends JpaRepository<ContactMessage, Integer> {

    List<ContactMessage> findAllByOrderByIdDesc();

    long countBySeenFalse();
}
