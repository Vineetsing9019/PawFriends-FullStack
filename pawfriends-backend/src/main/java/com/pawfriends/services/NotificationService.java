package com.pawfriends.services;


import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.pawfriends.dto.PageDto;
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

    // newest first: the plain list (the newest 100), or one page when "page" is sent
    public Object myNotifications(User user, Integer page, Integer size) {
        if (page == null) return notificationRepository.findTop100ByUserOrderByIdDesc(user);
        return PageDto.of(notificationRepository.findByUser(user, PageDto.request(page, size, Sort.by(Sort.Order.desc("id")))));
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
