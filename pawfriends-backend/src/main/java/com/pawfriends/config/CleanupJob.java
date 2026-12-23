package com.pawfriends.config;

import java.time.LocalDateTime;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.pawfriends.repositories.NotificationRepository;
import com.pawfriends.repositories.OtpCodeRepository;
import com.pawfriends.repositories.UserRepository;

// Housekeeping, once a day: tables that only ever grow are trimmed so they stay small and fast.
@Component
public class CleanupJob {

    private static final Logger log = LoggerFactory.getLogger(CleanupJob.class);

    @Autowired
    private OtpCodeRepository otpCodeRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private UserRepository userRepository;

    // first run 10 minutes after start, then every 24 hours
    @Scheduled(initialDelay = 10 * 60 * 1000L, fixedDelay = 24 * 60 * 60 * 1000L)
    @Transactional
    public void clean() {
        int codes = otpCodeRepository.deleteCreatedBefore(LocalDateTime.now().minusDays(1));          // codes live 10 minutes
        int notes = notificationRepository.deleteSeenBefore(LocalDateTime.now().minusDays(90));       // already read, 3 months old
        // people who registered more than a day ago and never entered a code (their codes went in the line above):
        // they cannot log in and own nothing, and the email is free for its real owner again
        int users = userRepository.deleteNeverVerifiedBefore(LocalDateTime.now().minusDays(1));
        if (codes + notes + users > 0) {
            log.info("Clean-up: removed {} old codes, {} old notifications and {} never-verified sign-ups", codes, notes, users);
        }
    }
}
