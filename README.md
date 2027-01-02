# 🐾 Animal Haven: Free Pet Adoption Website (Full Stack)

[![CI](https://github.com/Vineetsing9019/Animal-Haven/actions/workflows/ci.yml/badge.svg)](https://github.com/Vineetsing9019/Animal-Haven/actions/workflows/ci.yml)
[![Pages](https://github.com/Vineetsing9019/Animal-Haven/actions/workflows/pages.yml/badge.svg)](https://vineetsing9019.github.io/Animal-Haven/)
![Java 17](https://img.shields.io/badge/Java-17-orange)
![Spring Boot 4](https://img.shields.io/badge/Spring%20Boot-4.0-6db33f)
![React 19](https://img.shields.io/badge/React-19-61dafb)
![MySQL 8](https://img.shields.io/badge/MySQL-8-4479a1)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**Animal Haven** is a full stack web application where people can adopt pets for free, list a pet that needs a new home, and track their adoption requests. An admin reviews every listing and every request.

Built with **React** (front end), **Java Spring Boot** (REST API) and **MySQL** (database).
There are no payments anywhere: adoption is always free.

## 🌐 Live demo

**Website:** https://vineetsing9019.github.io/Animal-Haven/
**API:** https://pawfriends-demo-api.onrender.com/api/ping

| Login | Email | Password |
|---|---|---|
| Admin | vineet@gmail.com | Vineet@123 |
| User | amit@gmail.com | Amit@123 |

Or just tap **Try as User** / **Try as Admin** on the login page.

Notes about the online demo:
- It runs on free hosting. The first visit after a quiet time can take **2 to 3 minutes** while the server wakes up (the site shows a countdown).
- If the API is asleep or paused, the website still shows the pets from a copy saved at build time (`public/snapshot.json`), but logging in and sending requests need the API. After changing the sample data (`DemoData.java`), start the API and run `npm run snapshot` in `pawfriends-frontend` to refresh that copy. To try everything, run it on your PC ([local](#how-to-run) or [Docker](#option-b-docker-compose)).
- The free host blocks email, so in the online demo the **OTP code is shown on the screen** when you register. Password reset is switched off there, and the demo accounts' passwords cannot be changed, so nobody can lock others out. When you run the app on your own PC with a Gmail set up, the code goes to the real inbox.
- The online demo uses an in-memory database with the same sample data. It resets whenever the server restarts.
- How it is hosted: the React site is on **GitHub Pages** (built by `.github/workflows/pages.yml`), and the Spring Boot API runs on **Render** (`render.yaml`, `pawfriends-backend/Dockerfile`, profile `demo`).

![Home page](docs/screenshots/home.png)

---

## Table of contents
1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [How it works (architecture)](#how-it-works-architecture)
4. [Screenshots](#screenshots)
5. [Project structure](#project-structure)
6. [How to run](#how-to-run) (local or Docker Compose)
7. [Tests and CI](#tests-and-ci)
8. [API documentation (Swagger UI)](#api-documentation-swagger-ui)
9. [Login details for testing](#login-details-for-testing)
10. [Real email OTP setup (Gmail)](#real-email-otp-setup-gmail)
11. [Database tables](#database-tables)
12. [Pages (39)](#pages-39)
13. [REST API](#rest-api)
14. [Business rules](#business-rules)
15. [Security](#security)
16. [What I learned](#what-i-learned)
17. [Author](#author)
18. [License](#license)

---

## Features

### For visitors (no login)
- Browse pets with **search, type, city, gender and sort** filters
- Pet details page with photo, age, breed, health and city
- **"Already requested" tag** on pets that someone has already asked for (with the count)
- **Adopted Pets** page: pets that found a home, and who adopted them
- **City: type it, or "📍 Use my live location"** on Register, Profile and the pet form (browser Geolocation API + a free no-key reverse geocoder); **Pets near me** sets the City filter. Typing always works when the location is refused
- **Share a pet on WhatsApp**, copy the link, or use the phone's share menu
- **WhatsApp, the free way** (plain `wa.me` links, no Business API, no key): share a happy story or an adopted pet, "Tell a friend about Animal Haven", and "Chat with us on WhatsApp" on the Contact page when the build has `VITE_SUPPORT_WHATSAPP`
- After the shelter approves a request for a pet listed by its owner, the owner and the adopter (only these two) get a **Chat on WhatsApp** button to plan the hand-over
- Happy stories, How it works, Care tips, FAQ, About, Privacy and Contact pages

### For users (after login)
- **Register with real email OTP**: a 6-digit code is sent to the inbox
- **Forgot password**: a reset code is sent by email
- Adoption request form (reason, home type, experience, phone, address)
- **My Requests** with a tracking timeline (Sent → Checking → Visit → Decision), an "Add to Google Calendar" link for the visit and a cancel option
- Favourites (heart button), notifications (bell with count), personal dashboard
- Edit profile and change password (changing it logs out every other device)
- **Rehome a pet**: list your own pet with a photo upload (the admin checks it first). You can **edit or remove your own listing**, and you are told when someone asks for your pet
- Write a happy story after adopting

### For the admin
- Dashboard with counts and a "pets by type" chart
- Add, edit and delete pets with a photo upload
- Approve or reject listings from users
- **Plan a visit** (date and place) before the decision, then approve or reject adoption requests with a note
- Block or unblock users
- Manage categories, contact messages and stories

### Emails the app sends
OTP code · Welcome · Request received · Request approved · Request rejected · Password changed

---

## Tech stack

| Layer | Technology |
|---|---|
| Front end | React 19, Vite, React Router 7, React Hook Form, Bootstrap 5 |
| Back end | Java 17, Spring Boot 4, Spring Web MVC, Spring Data JPA (Hibernate) |
| Security | Spring Security, JWT (jjwt), BCrypt password hashing |
| Validation | Jakarta Bean Validation (`@NotBlank`, `@Email`, `@Size` ...) |
| Email | Spring Mail with Gmail SMTP |
| Database | MySQL 8 (H2 in memory for the online demo and the tests) |
| Migrations | Flyway (versioned schema from `V1__init.sql`; `ddl-auto=validate` on MySQL, off on the H2 demo) |
| Caching | Caffeine (60 s, cleared on writes) for the hot read lists (categories, cities, public stats) |
| Monitoring | Spring Boot Actuator (`/actuator/health` with database status) |
| API docs | springdoc-openapi (OpenAPI 3.1, Swagger UI) |
| Testing | JUnit 5, Mockito, AssertJ, Spring MockMvc, Postman collection |
| DevOps | GitHub Actions (CI + GitHub Pages), Docker, Docker Compose |
| Build tools | Maven (back end), npm (front end) |
| IDE | Spring Tool Suite (STS) and VS Code |

---

## How it works (architecture)

```mermaid
flowchart LR
    U([Browser / phone]) --> R["React 19 app<br/>(Vite, React Router)<br/>port 5175"]
    R -- "HTTP + JSON<br/>Authorization: Bearer JWT" --> F
    subgraph API["Spring Boot REST API (port 8085)"]
        F["JWT filter +<br/>Spring Security"] --> C[Controllers]
        C --> S["Services<br/>(business rules)"]
        S --> Rep["Repositories<br/>(Spring Data JPA)"]
    end
    Rep -- JPA / Hibernate --> DB[("MySQL<br/>pawfriends_db<br/>9 tables")]
    S -- "OTP and alert emails" --> M["Gmail SMTP"]
    C -. "/swagger-ui" .-> SW["OpenAPI docs"]
```

1. The user fills a form in React. React sends the data to the API with `fetch`.
2. The **Controller** receives the request, and the **Service** applies the business rules.
3. The **Repository** (Spring Data JPA) saves or reads the data in MySQL.
4. On login, the API returns a **JWT token**. React keeps it and sends it with every request.
   A filter checks the token on each request, so the server keeps no session (stateless).

---

## Screenshots

| Pets list (filters) | Pet details |
|---|---|
| ![Pets](docs/screenshots/pets.png) | ![Details](docs/screenshots/details.png) |

| Adopted pets | Request tracking |
|---|---|
| ![Adopted](docs/screenshots/adopted.png) | ![Request](docs/screenshots/request.png) |

| User dashboard | Admin dashboard |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Admin](docs/screenshots/admin.png) |

| One-tap demo login | My adoption requests |
|---|---|
| ![Login](docs/screenshots/login.png) | ![My requests](docs/screenshots/my-requests.png) |

Mobile view:

<img src="docs/screenshots/phone.png" alt="Phone view" width="260">

---

## Project structure

```
Animal-Haven/
├── pawfriends-backend/          Spring Boot project (open this in STS)
│   ├── pom.xml
│   ├── secret.properties.example
│   ├── src/main/java/com/pawfriends/
│   │   ├── PawFriendsApplication.java   main class
│   │   ├── DemoData.java                sample data on first start
│   │   ├── config/          security, JWT, CORS, OpenAPI, error handling
│   │   ├── controllers/     REST endpoints
│   │   ├── services/        business logic, email, OTP
│   │   ├── repositories/    Spring Data JPA interfaces
│   │   ├── models/          JPA entities (tables)
│   │   └── dto/             request forms with validation
│   └── src/test/java/...        JUnit 5 + Mockito + MockMvc tests
├── pawfriends-frontend/         React project (Dockerfile + nginx.conf for Docker)
│   └── src/
│       ├── main.jsx         all routes
│       ├── api.js           fetch helper (adds the JWT token)
│       ├── auth.jsx         login state (Context API)
│       ├── components/      Layout, PetCard, ShareButtons, ...
│       └── pages/           user pages + pages/admin
├── docs/screenshots/
├── docs/postman/                Postman collection with tests
├── .github/workflows/           ci.yml (build + tests + Docker) and pages.yml (GitHub Pages)
├── docker-compose.yml           MySQL + API + site
└── .env.example                 settings for Docker Compose (copy to .env)
```

More detail: [back end README](pawfriends-backend/README.md) · [front end README](pawfriends-frontend/README.md)

---

## How to run

There are two ways: **A. on your PC** (STS + MySQL + npm) or **B. with Docker Compose** (one command, nothing else to install).

### Option A: on your PC

#### What you need
- Java 17 or newer
- MySQL 8 (running on `localhost:3306`)
- Node.js 18 or newer
- Spring Tool Suite (STS) or Eclipse

#### Step 1: Back end (STS)
1. **File → Import → Maven → Existing Maven Projects**, choose the `pawfriends-backend` folder → **Finish**.
2. Copy `secret.properties.example` to `secret.properties` (same folder as `pom.xml`) and fill in your MySQL password
   (and the Gmail details if you want real emails, see below).
3. Right-click `PawFriendsApplication.java` → **Run As → Spring Boot App**.
4. On the first start the app creates the `pawfriends_db` database and all tables. To also load the sample pets and the
   demo accounts below, keep `app.seed-demo-data=true` in `secret.properties` (it is off by default, so a real database
   never gets a known admin password). Without `app.jwt.secret` the app makes a random key and logins end on restart.

Without STS: `cd pawfriends-backend` and then `mvnw spring-boot:run`.

#### Step 2: Front end
```bash
cd pawfriends-frontend
npm install
npm run dev
```
Open **http://localhost:5175** in the browser.

### Option B: Docker Compose

Starts MySQL, the Spring Boot API and the React site (served by nginx) together.

```bash
cp .env.example .env      # then fill in DB_PASSWORD and JWT_SECRET (Gmail is optional)
docker compose up --build
```

| What | Address |
|---|---|
| Website | http://localhost:5175 |
| API | http://localhost:8085/api/ping |
| Swagger UI | http://localhost:8085/swagger-ui/index.html |

The first start creates the tables. Add `SEED_DEMO_DATA=true` to `.env` if you want the sample data. MySQL data and uploaded photos are kept in Docker volumes;
`docker compose down -v` removes them. Passwords are read only from `.env`, which git ignores.
The CI pipeline builds these images and starts the whole stack on every push, so the setup is checked automatically.

---

## Tests and CI

```bash
cd pawfriends-backend
./mvnw test          # Windows: mvnw test
```

103 tests with JUnit 5, Mockito and MockMvc (no MySQL needed: the app tests use an in-memory H2 database with the sample data):

| Test class | What it checks |
|---|---|
| `OtpServiceTest` | right, wrong, used, expired and locked codes (5 tries), the 60-second resend limit, the on-screen code in the online demo |
| `AdoptionServiceTest` | approve adopts the pet and rejects the other pending requests, reject, no second decision, max 3 pending, no duplicate request, cancel by the owner only |
| `JwtTokenUtilTest` | token claims and 24-hour expiry; tokens signed with another key, changed or expired are refused |
| `SecurityRulesTest` | the whole app: public endpoints, 401 without or with a bad token, 403 for a user on `/api/admin/**`, admin access, login and validation errors |

**Production-ready additions:**

- **Flyway** migrations own the schema (`V1__init.sql`, `ddl-auto=validate` on MySQL; turned off on the H2 demo and tests, which use `create`).
- **Pagination, filters and sort** on every list: `?page=0&size=12` returns `{ content, page, size, totalElements, totalPages, last }` (size capped at 50); with no `?page` the plain array is still returned, so existing clients keep working.
- **`/actuator/health`** reports the app and database status; a **request id** is written on every log line and returned in the `X-Request-Id` header.
- **Security headers** (HSTS, `nosniff`, frame `DENY`, Referrer-Policy) and **Dependabot** (Maven, npm, GitHub Actions).
- **Speed:** N+1 queries removed (`/api/pets` 12 → 2 SQL statements, `/api/admin/requests` 11 → 1), a **Caffeine** cache on the hot read lists, gzip and `open-in-view=false`.

**GitHub Actions** ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs on every push and pull request:
back end build + tests (Java 17), front end build (Node 22), and a Docker Compose job that builds the images, starts MySQL + API + site and checks that they answer.

**Postman:** [`docs/postman/PawFriends.postman_collection.json`](docs/postman/PawFriends.postman_collection.json) has 55 requests with 86 checks
(login saves `{{token}}`, register + OTP, my listings, favourites, contact, visit step, admin visit booking, paged pet list + city filter + admin request counts, log out everywhere, validation errors, 401/403 rules). Import it in Postman, or run it with the Postman CLI while the API is running:

```bash
postman collection run docs/postman/PawFriends.postman_collection.json --env-var baseUrl=http://localhost:8085
```

---

## API documentation (Swagger UI)

With the back end running, open **http://localhost:8085/swagger-ui/index.html** (OpenAPI JSON: `/v3/api-docs`).
Every endpoint is grouped (Auth, Pets, User, Admin, Contact) with a short summary. To try a protected endpoint,
call `POST /api/auth/login`, copy the `token`, click **Authorize** and paste it.

![Swagger UI](docs/screenshots/swagger.png)

---

## Login details for testing

Pattern: **Name → name@gmail.com → Name@123**

| Role | Email | Password |
|---|---|---|
| Admin | vineet@gmail.com | Vineet@123 |
| User | amit@gmail.com | Amit@123 |
| User | priya@gmail.com | Priya@123 |
| User | rohit, sneha, pooja, karan, neha, suresh, anjali @gmail.com | Name@123 |

The sample accounts are demo accounts, so the app never sends them real emails.
A new account registered with your own email gets real emails.

---

## Real email OTP setup (Gmail)

1. Use any Gmail account.
2. Google Account → **Security** → turn on **2-Step Verification**.
3. Security → **App passwords** → app name `Animal Haven` → **Create**. Google shows a 16-letter password.
4. Put the Gmail and that password in `secret.properties`:
   ```properties
   spring.mail.username=yourgmail@gmail.com
   spring.mail.password=abcd efgh ijkl mnop
   ```
5. Restart the back end and register with a real email. The 6-digit code arrives in the inbox (check spam the first time).

If no Gmail is set, the app still works: the code is printed in the console instead, like
`======== OTP for x@y.com (VERIFY_EMAIL): 123456 ========`.

> `secret.properties` is listed in `.gitignore`, so passwords are never pushed to GitHub.

---

## Database tables

Created automatically by JPA (`ddl-auto=update`):

| Table | What it stores |
|---|---|
| `users` | name, email, BCrypt password, role (USER / ADMIN), city, phone, verified, active |
| `category` | Dog, Cat, Bird, Rabbit, Cow |
| `pet` | name, breed, age, gender, city, photo, health, status, owner, adopted by |
| `adoption_request` | user, pet, reason, home type, experience, status, admin note |
| `favorite` | user + pet |
| `otp_code` | email, code, purpose, expiry time, wrong tries |
| `story` | happy adoption stories |
| `notification` | messages shown under the bell |
| `contact_message` | messages from the Contact page |

Relations: a **User** has many **AdoptionRequests**, a **Pet** has many **AdoptionRequests**, and a **Pet** belongs to one **Category**.

---

## Pages (39)

**Public:** Home, Pets, Pet details, Adopted, Stories, About, How it works, Care tips, FAQ, Privacy, Contact, 404

**Account:** Login, Register, Verify email (OTP), Forgot password, Reset password

**User:** Dashboard, Adopt form, My requests, Request details, Favourites, Notifications, Profile, Change password, Rehome a pet, My pets, Write story

**Admin:** Dashboard, Pets, Add pet, Edit pet, Listings to review, Requests, Request details, Users, Categories, Messages, Stories

---

## REST API

All endpoints start with `/api`.

| Area | Endpoints |
|---|---|
| Auth | `POST auth/register`, `auth/verify-email`, `auth/resend-code`, `auth/login`, `auth/forgot-password`, `auth/reset-password`, `auth/logout-all` |
| Profile | `GET/PUT me`, `PUT me/password` |
| Pets | `GET pets`, `pets/{id}`, `pets/adopted`, `pets/mine`, `POST pets`, `PUT pets/{id}/mine`, `PUT pets/{id}/withdraw`, `POST upload`, `GET categories`, `stats` |
| Requests | `POST requests`, `GET requests/my`, `requests/{id}`, `PUT requests/{id}/cancel` |
| Favourites | `GET favorites`, `favorites/ids`, `POST favorites/{petId}` |
| Others | `GET/POST stories`, `GET/DELETE notifications`, `notifications/count`, `PUT notifications/seen`, `POST contact` |
| Admin | `GET/POST admin/pets`, `PUT/DELETE admin/pets/{id}`, `PUT admin/pets/{id}/approve`, `/reject`, `GET admin/requests`, `PUT admin/requests/{id}/visit`, `/approve`, `/reject`, `GET admin/users`, `PUT admin/users/{id}/toggle-active`, `POST/PUT admin/categories`, `GET admin/messages`, `PUT admin/messages/{id}/seen`, `DELETE admin/messages/{id}`, `DELETE admin/stories/{id}` |

---

## Business rules

- Many users can request the same available pet, but one user cannot request the same pet twice, cannot ask again after a rejection, and cannot request their own listing.
- A user can have at most **3 open requests** (pending or visit booked) at a time.
- When the admin **approves** one request, the pet moves to **Adopted** and the other pending requests for that pet are **rejected automatically**. Everyone gets a notification and an email.
- A pet listed by a user starts as **Review** and is shown only after the admin approves it.
- Pet status: `REVIEW → AVAILABLE → ADOPTED` (or `REJECTED`, or `WITHDRAWN` by its owner). Review, rejected and withdrawn pets are hidden from everyone except the owner and the admin.
- Request status: `PENDING → VISIT → APPROVED` (or `REJECTED` / `CANCELLED`). The pet stays available until the admin approves.
- An adopted pet cannot be deleted, so its adoption history is kept.
- OTP: 6 digits, valid for **10 minutes**, a new code only after **60 seconds**, at most **5 wrong tries**.

---

## Validation

Every form is checked **twice**: in the browser (React Hook Form, rules in `pawfriends-frontend/src/rules.js`) so the user sees the error under the field at once, and again on the server (Jakarta Bean Validation with `@Valid`, rules in `pawfriends-backend/src/main/java/com/pawfriends/dto/Forms.java`), so wrong data is refused even if someone calls the API directly from Postman. Both sides use the same patterns.

| Field | Rule | Example that is refused |
|---|---|---|
| Name | letters, spaces and dots, 2 to 40 | `Amit1` |
| Email | `name@domain.com` format, max 80 | `a@b` |
| Password | 8 to 20, with a capital letter, a small letter, a number and a symbol | `test123` |
| Confirm password | must match | |
| New password | must be different from the current one | |
| Mobile | 10 digits starting with 6, 7, 8 or 9 | `1234567890` |
| City | letters and spaces, 2 to 30 | `Pune1` |
| OTP | exactly 6 digits (the Verify button stays off until then) | `12345` |
| Pet age | like `2 years` or `5 months` | `two` |
| Pet gender / size / status | only the allowed values | `Other` |
| Pet description | 10 to 500 characters | `hi` |
| Adoption reason / address | 10 to 500 / 10 to 200 characters | |
| Story | 20 to 1000 characters | |
| Contact subject / message | 3 to 100 / 10 to 1000 characters | |
| Photo upload | JPG, PNG or WEBP only, max 5 MB | a PDF file |

A wrong value returns **400** with a clear message and every field error, for example `{"message": "City: use only letters (2 to 30)", "errors": {"city": "City: use only letters (2 to 30)"}}`.

## Security

- Passwords are stored as **BCrypt** hashes, never as plain text.
- Login returns a **JWT token** (valid 24 hours). A filter checks it on every request.
- Role-based access: `/api/admin/**` is for `ROLE_ADMIN` only (others get **403**; no token gets **401**).
- The email must be verified with the OTP before the first login. Blocked users cannot log in.
- Login, OTP codes and the contact form are **rate limited** (too many tries returns **429**).
- Changing or resetting the password, or "log out everywhere", makes every old token invalid.
- The signing key is never in the code: it comes from `JWT_SECRET`.
- CORS allows only the React app's address.
- Every form is validated on both sides: React Hook Form in the browser and Jakarta Validation on the server.
- One error handler (`@RestControllerAdvice`) returns clear messages to the React app.
- These rules are checked by automated tests (`SecurityRulesTest`) on every push.

---

## What I learned

- Building a REST API in layers: Controller → Service → Repository
- JPA entities, relations (`@ManyToOne`) and Spring Data query methods
- Spring Security with JWT and role-based access
- Sending real emails with Gmail SMTP, and OTP verification
- File upload with `MultipartFile`
- React Router, the Context API for login state, React Hook Form, and calling an API with `fetch`
- A responsive Bootstrap layout that works on phones

---

## Author

**Vineetsing Girase**
Java Full Stack Developer (fresher)

- GitHub: [Vineetsing9019](https://github.com/Vineetsing9019)
- Portfolio: [vineetsing9019.github.io](https://vineetsing9019.github.io)

This project was made as the final full stack project for my Java Full Stack course.

---

## License

[MIT](LICENSE) © 2026 Vineetsing Girase
