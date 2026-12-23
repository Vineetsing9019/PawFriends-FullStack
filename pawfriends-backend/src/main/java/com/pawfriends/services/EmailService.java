package com.pawfriends.services;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

import com.pawfriends.models.User;

import jakarta.mail.internet.MimeMessage;

// Sends real emails through Gmail (settings in application.properties / secret.properties)
@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    @Autowired
    private JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String fromEmail;

    // false = never send (the tests turn this off: their made-up addresses would only bounce back)
    @Value("${app.mail.enabled:true}")
    private boolean mailEnabled;

    @Value("${app.frontend-url}")
    private String frontendUrl;

    // false = MAIL_USERNAME / MAIL_PASSWORD are not set yet
    public boolean isConfigured() {
        return mailEnabled && fromEmail != null && !fromEmail.isBlank();
    }

    // Send now. If it fails, the error goes back to the user (used for OTP codes).
    public void send(String to, String subject, String heading, String bodyHtml) {
        if (!isConfigured()) {
            log.info("[EMAIL NOT SET UP] To: {} | {}", to, subject);
            return;
        }
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, "UTF-8");
            helper.setFrom(fromEmail, "Paw Friends");
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(template(heading, bodyHtml), true);   // true = HTML email
            mailSender.send(message);
            log.info("[EMAIL SENT] To: {} | {}", to, subject);
        } catch (Exception e) {
            log.warn("[EMAIL FAILED] To: {} | {}", to, e.getMessage());
            throw new RuntimeException("Could not send the email. Please try again in a minute.");
        }
    }

    // Send in the background (the click does not wait for Gmail), and never break the action
    // if the email fails (approve, reject, welcome ...)
    @Async
    public void sendToUser(User user, String subject, String heading, String bodyHtml) {
        if (user == null || user.isDemoAccount()) {
            return;     // sample accounts have made-up emails: nothing is sent
        }
        try {
            send(user.getEmail(), subject, heading, bodyHtml);
        } catch (RuntimeException e) {
            // already in the log
        }
    }

    // makes text typed by people (names, notes, addresses) safe to put inside an email's HTML
    public static String esc(String text) {
        return text == null ? "" : HtmlUtils.htmlEscape(text);
    }

    public String link(String path) {
        return frontendUrl + path;
    }

    // Simple email design: blue header, white box, footer
    private String template(String heading, String bodyHtml) {
        return "<div style='font-family:Arial,sans-serif;background:#f3f6fb;padding:24px'>"
                + "<div style='max-width:520px;margin:auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb'>"
                + "<div style='background:#0d6efd;color:#fff;padding:16px 22px;font-size:20px;font-weight:bold'>&#128062; Paw Friends</div>"
                + "<div style='padding:22px;color:#1f2937;font-size:15px;line-height:1.6'>"
                + "<h2 style='margin:0 0 12px;font-size:19px'>" + heading + "</h2>" + bodyHtml + "</div>"
                + "<div style='padding:14px 22px;background:#f8f9fa;color:#6b7280;font-size:12px'>"
                + "Paw Friends - free pet adoption. You got this email because of an action on your account.</div>"
                + "</div></div>";
    }
}
