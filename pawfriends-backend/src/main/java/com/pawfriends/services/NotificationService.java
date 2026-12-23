package com.pawfriends.services;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.pawfriends.models.Notification;
import com.pawfriends.models.User;
import com.pawfriends.repositories.NotificationRepository;
import com.pawfriends.repositories.UserRepository;

// The bell icon: messages inside the app
@Service
public class NotificationService {

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private UserRepository userRepository;

    public void notify(User user, String message, String link) {
        if (user == null) return;
        Notification n = new Notification();
        n.setUser(user);
        n.setMessage(message);
        n.setLink(link);
        notificationRepository.save(n);
    }

    // every admin gets the message (new request, new listing, new contact message)
    public void notifyAdmins(String message, String link) {
        for (User admin : userRepository.findByRole("ROLE_ADMIN")) {
            notify(admin, message, link);
        }
    }

    public List<Notification> myNotifications(User user) {
        return notificationRepository.findTop100ByUserOrderByIdDesc(user);
    }

    public long unseenCount(User user) {
        return notificationRepository.countByUserAndSeenFalse(user);
    }

    @Transactional
    public void markAllSeen(User user) {
        notificationRepository.markAllSeen(user);
    }

    // "Clear all" on the bell page
    @Transactional
    public void clearAll(User user) {
        notificationRepository.deleteAllOf(user);
    }
}
