package com.pawfriends.services;


import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import com.pawfriends.dto.Forms.ContactForm;
import com.pawfriends.dto.PageDto;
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

    // newest first: the plain list, or one page when "page" is sent
    public Object all(Integer page, Integer size) {
        if (page == null) return contactMessageRepository.findAllByOrderByIdDesc();
        return PageDto.of(contactMessageRepository.findAll(PageDto.request(page, size, Sort.by(Sort.Order.desc("id")))));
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
