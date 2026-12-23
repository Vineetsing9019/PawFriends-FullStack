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
import java.util.List;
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

    // the codes that can still be entered (not used, not expired), newest first
    private void liveCodesAre(OtpCode... codes) {
        when(otpCodeRepository.findByEmailAndPurposeAndUsedFalseAndExpiresAtAfterOrderByIdDesc(eq(EMAIL), eq(OtpService.VERIFY_EMAIL), any()))
                .thenReturn(List.of(codes));
    }

    @Test
    void correctCodeIsAcceptedAndMarkedUsed() {
        OtpCode otp = code("123456", LocalDateTime.now().plusMinutes(5));
        liveCodesAre(otp);

        assertThat(otpService.checkCode(" Amit@Gmail.com ", OtpService.VERIFY_EMAIL, " 123456 ")).isSameAs(otp);

        assertThat(otp.isUsed()).isTrue();
        verify(otpCodeRepository).save(otp);
        verify(otpCodeRepository).markAllUsed(EMAIL, OtpService.VERIFY_EMAIL);     // the other codes stop working
    }

    @Test
    void anEarlierCodeThatIsStillValidIsAcceptedAndItsOwnRowComesBack() {
        OtpCode first = code("111111", LocalDateTime.now().plusMinutes(3));
        first.setPendingName("Real Owner");
        OtpCode second = code("222222", LocalDateTime.now().plusMinutes(9));
        second.setPendingName("Someone Else");
        liveCodesAre(second, first);

        OtpCode used = otpService.checkCode(EMAIL, OtpService.VERIFY_EMAIL, "111111");

        assertThat(used).isSameAs(first);
        assertThat(used.getPendingName()).isEqualTo("Real Owner");
        assertThat(second.isUsed()).isFalse();      // closed by markAllUsed in the database, not by this row
    }

    @Test
    void wrongCodeCountsATryAndGivesTheSameMessageAsEveryOtherFailure() {
        OtpCode otp = code("123456", LocalDateTime.now().plusMinutes(5));
        liveCodesAre(otp);

        assertThatThrownBy(() -> otpService.checkCode(EMAIL, OtpService.VERIFY_EMAIL, "000000"))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining(OtpService.WRONG_CODE);
        assertThat(otp.getAttempts()).isEqualTo(1);
        assertThat(otp.isUsed()).isFalse();
    }

    @Test
    void afterFiveWrongTriesEvenTheRightCodeIsRefused() {
        OtpCode otp = code("123456", LocalDateTime.now().plusMinutes(5));
        otp.setAttempts(5);
        liveCodesAre(otp);

        assertThatThrownBy(() -> otpService.checkCode(EMAIL, OtpService.VERIFY_EMAIL, "123456"))
                .hasMessageContaining(OtpService.WRONG_CODE);
        assertThat(otp.isUsed()).isFalse();
    }

    @Test
    void noCodeAtAllOrOnlyUsedAndExpiredOnesGiveTheSameMessage() {
        liveCodesAre();     // used and expired codes are never returned by the query

        assertThatThrownBy(() -> otpService.checkCode(EMAIL, OtpService.VERIFY_EMAIL, "123456"))
                .isInstanceOfSatisfying(ResponseStatusException.class, e -> {
                    assertThat(e.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
                    assertThat(e.getReason()).isEqualTo("Wrong or expired code. Please check it, or ask for a new code.");
                });
    }

    @Test
    void theRegisterDetailsAreSavedOnTheCodeRow() {
        latestCodeIs(null);
        when(emailService.isConfigured()).thenReturn(true);

        otpService.sendCode(EMAIL, "Amit", OtpService.VERIFY_EMAIL, new OtpService.Pending("Amit", "hash-of-password", "9876543201", "Pune"));

        ArgumentCaptor<OtpCode> saved = ArgumentCaptor.forClass(OtpCode.class);
        verify(otpCodeRepository).save(saved.capture());
        assertThat(saved.getValue().getPendingName()).isEqualTo("Amit");
        assertThat(saved.getValue().getPendingPasswordHash()).isEqualTo("hash-of-password");
        assertThat(saved.getValue().getPendingPhone()).isEqualTo("9876543201");
        assertThat(saved.getValue().getPendingCity()).isEqualTo("Pune");
    }

    @Test
    void anUnknownEmailWaitsSixtySecondsLikeARealOne() {
        when(rateLimiter.waitSeconds("otp-wait:RESET_PASSWORD:nobody@example.com", 60)).thenReturn(0L, 42L);

        otpService.pretendSend("Nobody@example.com", OtpService.RESET_PASSWORD);
        assertThatThrownBy(() -> otpService.pretendSend("nobody@example.com", OtpService.RESET_PASSWORD))
                .isInstanceOfSatisfying(ResponseStatusException.class, e -> {
                    assertThat(e.getStatusCode()).isEqualTo(HttpStatus.TOO_MANY_REQUESTS);
                    assertThat(e.getReason()).isEqualTo("Please wait 42 seconds before asking for a new code");
                });
        verify(otpCodeRepository, never()).save(any());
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
