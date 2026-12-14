# Paw Friends: back end (Spring Boot REST API)

The REST API for [Paw Friends](../README.md), a free pet adoption website.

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
| `config` | `SecurityConfig` (rules, CORS, BCrypt), `JwtTokenUtil` (make / read tokens), `JwtTokenFilter` (checks the token on each request), `WebConfig` (serves `/uploads/**`), `GlobalExceptionHandler` (clear error messages) |
| `controllers` | `AuthController`, `PetController`, `AdoptionController`, `ContactController`, `AdminController` |
| `services` | Business logic: `AuthService`, `OtpService`, `EmailService`, `PetService`, `AdoptionService`, `FavoriteService`, `StoryService`, `NotificationService`, `FileStorageService`, `ContactService`, `MyUserDetailsService` |
| `repositories` | Spring Data JPA interfaces, one for each table |
| `models` | JPA entities: `User`, `Category`, `Pet`, `AdoptionRequest`, `Favorite`, `OtpCode`, `Story`, `Notification`, `ContactMessage` |
| `dto` | `Forms.java`: request bodies as Java records with validation |
| root | `PawFriendsApplication` (main class), `DemoData` (adds sample data when the database is empty) |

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
