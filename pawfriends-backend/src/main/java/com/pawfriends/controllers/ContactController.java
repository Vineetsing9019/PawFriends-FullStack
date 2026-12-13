package com.pawfriends.controllers;

import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.pawfriends.dto.Forms.ContactForm;
import com.pawfriends.services.ContactService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api")
public class ContactController {

    @Autowired
    private ContactService contactService;

    @PostMapping("/contact")
    public Map<String, String> send(@Valid @RequestBody ContactForm form) {
        contactService.save(form);
        return Map.of("message", "Thank you, " + form.name() + "! We got your message and will reply by email.");
    }
}
