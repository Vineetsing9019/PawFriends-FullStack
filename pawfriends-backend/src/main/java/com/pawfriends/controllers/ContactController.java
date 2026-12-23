package com.pawfriends.controllers;

import java.util.Map;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.pawfriends.config.ClientIp;
import com.pawfriends.config.RateLimiter;
import com.pawfriends.dto.Forms.ContactForm;
import com.pawfriends.services.ContactService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

@Tag(name = "Contact", description = "Contact page")
@RestController
@RequestMapping("/api")
public class ContactController {

    @Autowired
    private ContactService contactService;

    @Autowired
    private RateLimiter rateLimiter;

    @Autowired
    private ClientIp clientIp;

    @Operation(summary = "Send a message from the Contact page (max 5 an hour)")
    @PostMapping("/contact")
    public Map<String, String> send(@Valid @RequestBody ContactForm form, HttpServletRequest request) {
        rateLimiter.check("contact:" + clientIp.of(request), 5, 3600);
        contactService.save(form);
        return Map.of("message", "Thank you, " + form.name() + "! We got your message and will reply by email.");
    }
}
