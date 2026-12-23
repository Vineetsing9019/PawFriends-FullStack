package com.pawfriends.services;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import com.pawfriends.models.User;

// Emails about an action go out only after the action is really saved.
class EmailServiceTest {

    private EmailService emailService;
    private EmailService background;     // stands for the @Async call through Spring
    private User user;

    @BeforeEach
    void setUp() {
        emailService = new EmailService();
        background = mock(EmailService.class);
        ReflectionTestUtils.setField(emailService, "self", background);
        user = new User();
        user.setEmail("someone@example.com");
    }

    @AfterEach
    void cleanUp() {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.clearSynchronization();
        }
        TransactionSynchronizationManager.setActualTransactionActive(false);
    }

    @Test
    void outsideATransactionTheEmailIsQueuedAtOnce() {
        emailService.sendToUser(user, "Subject", "Heading", "<p>Body</p>");

        verify(background).sendInBackground("someone@example.com", "Subject", "Heading", "<p>Body</p>");
    }

    @Test
    void insideATransactionTheEmailWaitsForTheCommit() {
        TransactionSynchronizationManager.initSynchronization();
        TransactionSynchronizationManager.setActualTransactionActive(true);

        emailService.sendToUser(user, "Approved!", "Approved!", "<p>Yours</p>");
        verify(background, never()).sendInBackground(anyString(), anyString(), anyString(), anyString());

        // the transaction commits
        for (TransactionSynchronization s : TransactionSynchronizationManager.getSynchronizations()) {
            s.afterCommit();
        }
        verify(background).sendInBackground("someone@example.com", "Approved!", "Approved!", "<p>Yours</p>");
    }

    @Test
    void aRolledBackTransactionSendsNothing() {
        TransactionSynchronizationManager.initSynchronization();
        TransactionSynchronizationManager.setActualTransactionActive(true);

        emailService.sendToUser(user, "Approved!", "Approved!", "<p>Yours</p>");

        // the transaction rolls back: only afterCompletion runs, never afterCommit
        for (TransactionSynchronization s : TransactionSynchronizationManager.getSynchronizations()) {
            s.afterCompletion(TransactionSynchronization.STATUS_ROLLED_BACK);
        }
        verify(background, never()).sendInBackground(anyString(), anyString(), anyString(), anyString());
    }

    @Test
    void sampleAccountsNeverGetEmail() {
        user.setDemoAccount(true);

        emailService.sendToUser(user, "Subject", "Heading", "<p>Body</p>");

        verify(background, never()).sendInBackground(anyString(), anyString(), anyString(), anyString());
    }
}
