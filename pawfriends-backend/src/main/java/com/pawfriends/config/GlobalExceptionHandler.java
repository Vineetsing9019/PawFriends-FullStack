package com.pawfriends.config;

import java.util.LinkedHashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.ConcurrencyFailureException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

// Every error goes back to React as { "message": "..." }, so React can show it to the user
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    private static ResponseEntity<Map<String, String>> message(HttpStatus status, String message) {
        return ResponseEntity.status(status).body(Map.of("message", message));
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> handleStatus(ResponseStatusException e) {
        return ResponseEntity.status(e.getStatusCode()).body(Map.of("message", String.valueOf(e.getReason())));
    }

    // @NotBlank, @Email ... failed: { "message": first error, "errors": { field: message, ... } }
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidation(MethodArgumentNotValidException e) {
        Map<String, String> errors = new LinkedHashMap<>();
        e.getBindingResult().getFieldErrors().forEach(f -> errors.putIfAbsent(f.getField(), f.getDefaultMessage()));
        String msg = e.getBindingResult().getFieldErrors().isEmpty()
                ? "Please check the form"
                : e.getBindingResult().getFieldErrors().get(0).getDefaultMessage();
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("message", msg);
        body.put("errors", errors);
        return ResponseEntity.badRequest().body(body);
    }

    // login with an email that is not verified yet
    @ExceptionHandler(NotVerifiedException.class)
    public ResponseEntity<Map<String, String>> handleNotVerified(NotVerifiedException e) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(Map.of("message", e.getMessage(), "code", "NOT_VERIFIED", "email", e.getEmail()));
    }

    // /api/pets/abc: "abc" is not a number, so there is no such pet
    @ExceptionHandler({ MethodArgumentTypeMismatchException.class, NoResourceFoundException.class })
    public ResponseEntity<Map<String, String>> handleNotFound(Exception e) {
        return message(HttpStatus.NOT_FOUND, "Not found");
    }

    // the body is not valid JSON
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, String>> handleBadJson(HttpMessageNotReadableException e) {
        return message(HttpStatus.BAD_REQUEST, "Please check the form");
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<Map<String, String>> handleBigFile(MaxUploadSizeExceededException e) {
        return message(HttpStatus.PAYLOAD_TOO_LARGE, "The photo must be smaller than 5 MB");
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<Map<String, String>> handleMethod(HttpRequestMethodNotSupportedException e) {
        return message(HttpStatus.METHOD_NOT_ALLOWED, "This action is not allowed here");
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<Map<String, String>> handleDenied(AccessDeniedException e) {
        return message(HttpStatus.FORBIDDEN, "You are not allowed to do this");
    }

    // the database said no: a unique key (the same thing saved twice at the same moment) or a value
    // that does not fit its column. We cannot tell which, so the message does not pretend to know.
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> handleConflict(DataIntegrityViolationException e) {
        log.warn("Conflict: {}", e.getMostSpecificCause().getMessage());
        return message(HttpStatus.CONFLICT, "Could not save. Please check the values.");
    }

    // two people changed the same pet or request at the same moment and this one waited too long for its turn
    @ExceptionHandler(ConcurrencyFailureException.class)
    public ResponseEntity<Map<String, String>> handleBusy(ConcurrencyFailureException e) {
        log.warn("Busy: {}", e.getMostSpecificCause().getMessage());
        return message(HttpStatus.CONFLICT, "Someone else just changed this. Please refresh the page and try again.");
    }

    // anything else: log it, never show Java details to visitors.
    // Other Spring errors (415 wrong content type, 400 missing parameter ...) keep their own status.
    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, String>> handleAny(Exception e) {
        if (e instanceof ErrorResponse er) {
            HttpStatus status = HttpStatus.resolve(er.getStatusCode().value());
            if (status != null && !status.is5xxServerError()) {
                return message(status, "Please check the request");
            }
        }
        log.error("Unexpected error", e);
        return message(HttpStatus.INTERNAL_SERVER_ERROR, "Something went wrong on our side. Please try again.");
    }
}
