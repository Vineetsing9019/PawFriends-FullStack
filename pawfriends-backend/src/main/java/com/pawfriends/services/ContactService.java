package com.pawfriends.services;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.pawfriends.dto.Forms.ContactForm;
import com.pawfriends.models.ContactMessage;
import com.pawfriends.repositories.ContactMessageRepository;

@Service
public class ContactService {

    @Autowired
    private ContactMessageRepository contactMessageRepository;

    @Autowired
    private NotificationService notificationService;

    public ContactMessage save(ContactForm form) {
        ContactMessage m = new ContactMessage();
        m.setName(form.name());
        m.setEmail(form.email());
        m.setSubject(form.subject());
        m.setMessage(form.message());
        m = contactMessageRepository.save(m);
        notificationService.notifyAdmins("New message from " + form.name() + ": " + form.subject(), "/admin/messages");
        return m;
    }

    public List<ContactMessage> all() {
        return contactMessageRepository.findAllByOrderByIdDesc();
    }

    public void markSeen(Integer id) {
        contactMessageRepository.findById(id).ifPresent(m -> {
            m.setSeen(true);
            contactMessageRepository.save(m);
        });
    }

    public void delete(Integer id) {
        contactMessageRepository.deleteById(id);
    }
}
