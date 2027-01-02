# Animal Haven: back end (Spring Boot REST API)

The REST API for [Animal Haven](../README.md), a free pet adoption website.

| | |
|---|---|
| Language | Java 17 |
| Framework | Spring Boot 4 (Web MVC, Data JPA, Security, Validation, Mail) |
| Database | MySQL 8 (`pawfriends_db`, created automatically) |
| Login | JWT token + BCrypt passwords |
| Port | **8085** |

## Run in STS
1. **File → Import → Maven → Existing Maven Projects** → choose this folder → **Finish**.
2. Copy `secret.properties.example` to `secret.properties` and fill in:
   - `spring.datasource.password`: your MySQL root password
   - `spring.mail.username` / `spring.mail.password`: a Gmail and its App Password (optional)
3. Right-click `PawFriendsApplication.java` → **Run As → Spring Boot App**.
4. Check it is running: open http://localhost:8085/api/ping

Command line: `mvnw spring-boot:run` (Windows) or `./mvnw spring-boot:run` (Mac / Linux).

## Packages

| Package | What is inside |
|---|---|
| `config` | `SecurityConfig` (rules, CORS, BCrypt), `JwtTokenUtil` (make / read tokens), `JwtTokenFilter` (checks the token on each request), `WebConfig` (serves `/uploads/**`), `GlobalExceptionHandler` (clear error messages), `RateLimiter` + `ClientIp` (limits per visitor; the address comes from the host's proxy, not from a header the visitor can write), `CleanupJob` (daily: old codes, read notifications, sign-ups never verified for a day) |
| `controllers` | `AuthController`, `PetController`, `AdoptionController`, `ContactController`, `AdminController` |
| `services` | Business logic: `AuthService`, `OtpService`, `EmailService`, `PetService`, `AdoptionService`, `FavoriteService`, `StoryService`, `NotificationService`, `FileStorageService`, `ContactService`, `MyUserDetailsService` |
| `repositories` | Spring Data JPA interfaces, one for each table |
| `models` | JPA entities: `User`, `Category`, `Pet`, `AdoptionRequest`, `Favorite`, `OtpCode`, `Story`, `Notification`, `ContactMessage` |
| `dto` | `Forms.java`: request bodies as Java records with validation |
| root | `PawFriendsApplication` (main class), `DemoData` (adds sample data when the database is empty) |

## Safety rules built in (round 2)

- **Sign-up**: the name and password typed in the register form are saved with the 6-digit code (`OtpCode.pending...`) and reach the account only when that code is entered. Registering someone else's email first gives nothing.
- **Same answers**: resend-code, forgot-password, verify and reset answer the same for an email with and without an account.
- **Two people at once**: every change to a pet or a request first locks the rows (person → pet → request, `@Lock(PESSIMISTIC_WRITE)`), so a double tap or two admins cannot both win. See `ConcurrencyTest`.
- **Photos**: `/api/upload` checks the real bytes, turns the photo upright and saves it again as a JPG of at most 1600 px. That removes the GPS position phones hide in photos. 20 uploads a day per person.
- **Emails** about an action are sent only after the database change is saved (after commit).
- MySQL note: `ddl-auto=update` adds new columns but does not widen old ones. On an existing local database run once: `ALTER TABLE adoption_request MODIFY admin_note VARCHAR(300); ALTER TABLE pet MODIFY image_url VARCHAR(300);`

## Request flow
```
React  →  JwtTokenFilter (checks the token)  →  Controller  →  Service (rules)  →  Repository  →  MySQL
                                                                   └──> EmailService → Gmail SMTP
```

## Important settings (`application.properties`)
| Setting | Value |
|---|---|
| `server.port` | 8085 |
| `spring.jpa.hibernate.ddl-auto` | `update` (creates tables, keeps data) |
| `app.otp.valid-minutes` / `app.otp.resend-seconds` | 10 / 60 |
| `app.jwt.valid-hours` | 24 |
| `spring.servlet.multipart.max-file-size` | 5MB |
| `app.cors.allowed-origins` | `http://localhost:5175` (the React app) |

Passwords are never written in `application.properties`. They come from `secret.properties`
(git-ignored) or from the environment variables `DB_PASSWORD`, `MAIL_USERNAME` and `MAIL_PASSWORD`.

## Email without Gmail
If no Gmail is set, the OTP code is printed in the console:
```
======== OTP for x@y.com (VERIFY_EMAIL): 123456 ========
```

## Error responses
Every error comes back as JSON with a readable message, for example:
```json
{ "message": "Wrong code. 4 tries left." }
```
| Status | When |
|---|---|
| 400 | Validation failed or a business rule was broken |
| 401 | No token, or the token expired |
| 403 | A user tried an admin endpoint |
| 404 | The pet or request was not found |
| 413 | Uploaded photo bigger than 5 MB |
| 429 | Asked for a new OTP before 60 seconds |

The full API list is in the [main README](../README.md#rest-api).
