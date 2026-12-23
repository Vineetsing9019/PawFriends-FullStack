package com.pawfriends.services;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import com.pawfriends.config.RateLimiter;
import com.pawfriends.models.OtpCode;
import com.pawfriends.repositories.OtpCodeRepository;

@ExtendWith(MockitoExtension.class)
class OtpServiceTest {

    private static final String EMAIL = "amit@gmail.com";

    @Mock
    private OtpCodeRepository otpCodeRepository;

    @Mock
    private EmailService emailService;

    @Mock
    private RateLimiter rateLimiter;

    @InjectMocks
    private OtpService otpService;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(otpService, "validMinutes", 10);
        ReflectionTestUtils.setField(otpService, "resendSeconds", 60);
        ReflectionTestUtils.setField(otpService, "showCodeOnScreen", false);
    }

    private OtpCode code(String value, LocalDateTime expiresAt) {
        OtpCode otp = new OtpCode();
        otp.setEmail(EMAIL);
        otp.setCode(value);
        otp.setPurpose(OtpService.VERIFY_EMAIL);
        otp.setExpiresAt(expiresAt);
        return otp;
    }

    private void latestCodeIs(OtpCode otp) {
        when(otpCodeRepository.findFirstByEmailIgnoreCaseAndPurposeOrderByIdDesc(EMAIL, OtpService.VERIFY_EMAIL))
                .thenReturn(Optional.ofNullable(otp));
    }

    @Test
    void correctCodeIsAcceptedAndMarkedUsed() {
        OtpCode otp = code("123456", LocalDateTime.now().plusMinutes(5));
        latestCodeIs(otp);

        otpService.checkCode(EMAIL, OtpService.VERIFY_EMAIL, " 123456 ");

        assertThat(otp.isUsed()).isTrue();
        verify(otpCodeRepository).save(otp);
    }

    @Test
    void wrongCodeCountsATryAndSaysHowManyAreLeft() {
        OtpCode otp = code("123456", LocalDateTime.now().plusMinutes(5));
        latestCodeIs(otp);

        assertThatThrownBy(() -> otpService.checkCode(EMAIL, OtpService.VERIFY_EMAIL, "000000"))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("Wrong code. 4 tries left.");
        assertThat(otp.getAttempts()).isEqualTo(1);
        assertThat(otp.isUsed()).isFalse();
    }

    @Test
    void expiredCodeIsRefused() {
        latestCodeIs(code("123456", LocalDateTime.now().minusSeconds(1)));

        assertThatThrownBy(() -> otpService.checkCode(EMAIL, OtpService.VERIFY_EMAIL, "123456"))
                .hasMessageContaining("expired");
    }

    @Test
    void usedCodeCannotBeUsedAgain() {
        OtpCode otp = code("123456", LocalDateTime.now().plusMinutes(5));
        otp.setUsed(true);
        latestCodeIs(otp);

        assertThatThrownBy(() -> otpService.checkCode(EMAIL, OtpService.VERIFY_EMAIL, "123456"))
                .hasMessageContaining("already used");
    }

    @Test
    void afterFiveWrongTriesEvenTheRightCodeIsRefused() {
        OtpCode otp = code("123456", LocalDateTime.now().plusMinutes(5));
        otp.setAttempts(5);
        latestCodeIs(otp);

        assertThatThrownBy(() -> otpService.checkCode(EMAIL, OtpService.VERIFY_EMAIL, "123456"))
                .hasMessageContaining("Too many wrong tries");
        assertThat(otp.isUsed()).isFalse();
    }

    @Test
    void noCodeAtAll() {
        latestCodeIs(null);

        assertThatThrownBy(() -> otpService.checkCode(EMAIL, OtpService.VERIFY_EMAIL, "123456"))
                .hasMessageContaining("No code found");
    }

    @Test
    void sendCodeSavesASixDigitCodeValidForTenMinutesAndEmailsIt() {
        latestCodeIs(null);
        when(emailService.isConfigured()).thenReturn(true);

        String extra = otpService.sendCode(EMAIL, "Amit", OtpService.VERIFY_EMAIL);

        ArgumentCaptor<OtpCode> saved = ArgumentCaptor.forClass(OtpCode.class);
        verify(otpCodeRepository).save(saved.capture());
        assertThat(saved.getValue().getCode()).matches("\\d{6}");
        assertThat(saved.getValue().getExpiresAt())
                .isBetween(LocalDateTime.now().plusMinutes(9), LocalDateTime.now().plusMinutes(10).plusSeconds(1));
        verify(emailService).send(eq(EMAIL), anyString(), anyString(), anyString());
        assertThat(extra).isEmpty();
    }

    @Test
    void newCodeOnlyAfterSixtySeconds() {
        OtpCode last = code("123456", LocalDateTime.now().plusMinutes(10));
        last.setCreatedAt(LocalDateTime.now().minusSeconds(20));
        latestCodeIs(last);

        assertThatThrownBy(() -> otpService.sendCode(EMAIL, "Amit", OtpService.VERIFY_EMAIL))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.TOO_MANY_REQUESTS));
        verify(otpCodeRepository, never()).save(any());
    }

    @Test
    void onlineDemoShowsTheCodeOnScreenWhenEmailIsOff() {
        ReflectionTestUtils.setField(otpService, "showCodeOnScreen", true);
        latestCodeIs(null);
        when(emailService.isConfigured()).thenReturn(false);

        String extra = otpService.sendCode(EMAIL, "Amit", OtpService.VERIFY_EMAIL);

        ArgumentCaptor<OtpCode> saved = ArgumentCaptor.forClass(OtpCode.class);
        verify(otpCodeRepository).save(saved.capture());
        assertThat(extra).contains(saved.getValue().getCode());
    }

    @Test
    void onlineDemoNeverShowsAPasswordResetCode() {
        ReflectionTestUtils.setField(otpService, "showCodeOnScreen", true);
        when(emailService.isConfigured()).thenReturn(false);

        assertThatThrownBy(() -> otpService.sendCode(EMAIL, "Amit", OtpService.RESET_PASSWORD))
                .isInstanceOfSatisfying(ResponseStatusException.class, e -> {
                    assertThat(e.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
                    assertThat(e.getReason()).isEqualTo("Password reset is off in the online demo. Use the demo accounts.");
                });
        verify(otpCodeRepository, never()).save(any());
        verify(emailService, never()).send(anyString(), anyString(), anyString(), anyString());
    }

    @Test
    void resetCodeIsEmailedButNeverReturnedWhenEmailWorks() {
        ReflectionTestUtils.setField(otpService, "showCodeOnScreen", true);
        when(otpCodeRepository.findFirstByEmailIgnoreCaseAndPurposeOrderByIdDesc(EMAIL, OtpService.RESET_PASSWORD))
                .thenReturn(Optional.empty());
        when(emailService.isConfigured()).thenReturn(true);

        String extra = otpService.sendCode(EMAIL, "Amit", OtpService.RESET_PASSWORD);

        assertThat(extra).isEmpty();
        verify(emailService).send(eq(EMAIL), anyString(), anyString(), anyString());
    }
}
