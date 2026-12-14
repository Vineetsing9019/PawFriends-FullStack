# 🐾 Paw Friends: Free Pet Adoption Website (Full Stack)

**Paw Friends** is a full stack web application where people can adopt pets for free, list a pet that needs a new home, and track their adoption requests. An admin reviews every listing and every request.

Built with **React** (front end), **Java Spring Boot** (REST API) and **MySQL** (database).
There are no payments anywhere: adoption is always free.

## 🌐 Live demo

**Website:** https://vineetsing9019.github.io/PawFriends-FullStack/
**API:** https://pawfriends-demo-api.onrender.com/api/ping

| Login | Email | Password |
|---|---|---|
| Admin | vineet@gmail.com | Vineet@123 |
| User | amit@gmail.com | Amit@123 |

Notes about the online demo:
- It runs on free hosting. The first visit after a quiet time takes **about 1 minute** while the server wakes up.
- The free host blocks email, so in the online demo the **OTP code is shown on the screen** when you register. When you run the app on your own PC with a Gmail set up, the code goes to the real inbox.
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
6. [How to run](#how-to-run)
7. [Login details for testing](#login-details-for-testing)
8. [Real email OTP setup (Gmail)](#real-email-otp-setup-gmail)
9. [Database tables](#database-tables)
10. [Pages (39)](#pages-39)
11. [REST API](#rest-api)
12. [Business rules](#business-rules)
13. [Security](#security)
14. [What I learned](#what-i-learned)
15. [Author](#author)

---

## Features

### For visitors (no login)
- Browse pets with **search, type, city, gender and sort** filters
- Pet details page with photo, age, breed, health and city
- **"Already requested" tag** on pets that someone has already asked for (with the count)
- **Adopted Pets** page: pets that found a home, and who adopted them
- **Share a pet on WhatsApp**, copy the link, or use the phone's share menu
- Happy stories, How it works, Care tips, FAQ, About, Privacy and Contact pages

### For users (after login)
- **Register with real email OTP**: a 6-digit code is sent to the inbox
- **Forgot password**: a reset code is sent by email
- Adoption request form (reason, home type, experience, phone, address)
- **My Requests** with a tracking timeline (Sent → Checking → Decision) and a cancel option
- Favourites (heart button), notifications (bell with count), personal dashboard
- Edit profile and change password
- **Rehome a pet**: list your own pet with a photo upload (the admin checks it first)
- Write a happy story after adopting

### For the admin
- Dashboard with counts and a "pets by type" chart
- Add, edit and delete pets with a photo upload
- Approve or reject listings from users
- Approve or reject adoption requests with a note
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
| Database | MySQL 8 |
| Build tools | Maven (back end), npm (front end) |
| IDE | Spring Tool Suite (STS) and VS Code |

---

## How it works (architecture)

```
 React app (port 5175)  ──HTTP + JSON──>  Spring Boot REST API (port 8085)  ──JPA──>  MySQL (pawfriends_db)
   pages, forms,         JWT token in      Controller → Service → Repository           9 tables
   React Router          "Authorization"                 │
                          header                         └──> Gmail SMTP (OTP and alert emails)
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

Mobile view:

<img src="docs/screenshots/phone.png" alt="Phone view" width="260">

---

## Project structure

```
PawFriends-FullStack/
├── pawfriends-backend/          Spring Boot project (open this in STS)
│   ├── pom.xml
│   ├── secret.properties.example
│   └── src/main/java/com/pawfriends/
│       ├── PawFriendsApplication.java   main class
│       ├── DemoData.java                sample data on first start
│       ├── config/          security, JWT, CORS, error handling
│       ├── controllers/     REST endpoints
│       ├── services/        business logic, email, OTP
│       ├── repositories/    Spring Data JPA interfaces
│       ├── models/          JPA entities (tables)
│       └── dto/             request forms with validation
├── pawfriends-frontend/         React project
│   └── src/
│       ├── main.jsx         all routes
│       ├── api.js           fetch helper (adds the JWT token)
│       ├── auth.jsx         login state (Context API)
│       ├── components/      Layout, PetCard, ShareButtons, ...
│       └── pages/           user pages + pages/admin
└── docs/screenshots/
```

More detail: [back end README](pawfriends-backend/README.md) · [front end README](pawfriends-frontend/README.md)

---

## How to run

### What you need
- Java 17 or newer
- MySQL 8 (running on `localhost:3306`)
- Node.js 18 or newer
- Spring Tool Suite (STS) or Eclipse

### Step 1: Back end (STS)
1. **File → Import → Maven → Existing Maven Projects**, choose the `pawfriends-backend` folder → **Finish**.
2. Copy `secret.properties.example` to `secret.properties` (same folder as `pom.xml`) and fill in your MySQL password
   (and the Gmail details if you want real emails, see below).
3. Right-click `PawFriendsApplication.java` → **Run As → Spring Boot App**.
4. On the first start the app creates the `pawfriends_db` database, all 9 tables and the sample data. The console shows:
   `Paw Friends: sample data ready. Admin login: vineet@gmail.com / Vineet@123`

Without STS: `cd pawfriends-backend` and then `mvnw spring-boot:run`.

### Step 2: Front end
```bash
cd pawfriends-frontend
npm install
npm run dev
```
Open **http://localhost:5175** in the browser.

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
3. Security → **App passwords** → app name `Paw Friends` → **Create**. Google shows a 16-letter password.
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
| Auth | `POST auth/register`, `auth/verify-email`, `auth/resend-code`, `auth/login`, `auth/forgot-password`, `auth/reset-password` |
| Profile | `GET/PUT me`, `PUT me/password` |
| Pets | `GET pets`, `pets/{id}`, `pets/adopted`, `pets/mine`, `POST pets`, `POST upload`, `GET categories`, `stats` |
| Requests | `POST requests`, `GET requests/my`, `requests/{id}`, `PUT requests/{id}/cancel` |
| Favourites | `GET favorites`, `favorites/ids`, `POST favorites/{petId}` |
| Others | `GET/POST stories`, `GET notifications`, `notifications/count`, `PUT notifications/seen`, `POST contact` |
| Admin | `GET/POST admin/pets`, `PUT/DELETE admin/pets/{id}`, `PUT admin/pets/{id}/approve`, `/reject`, `GET admin/requests`, `PUT admin/requests/{id}/approve`, `/reject`, `GET admin/users`, `PUT admin/users/{id}/toggle-active`, `POST/PUT admin/categories`, `GET admin/messages`, `PUT admin/messages/{id}/seen`, `DELETE admin/messages/{id}`, `DELETE admin/stories/{id}` |

---

## Business rules

- Many users can request the same available pet, but one user cannot request the same pet twice.
- A user can have at most **3 pending requests** at a time.
- When the admin **approves** one request, the pet moves to **Adopted** and the other pending requests for that pet are **rejected automatically**. Everyone gets a notification and an email.
- A pet listed by a user starts as **Review** and is shown only after the admin approves it.
- Pet status: `REVIEW → AVAILABLE → ADOPTED` (or `REJECTED`).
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

A wrong value returns **400** with one clear message, for example `{"message": "City: use only letters (2 to 30)"}`.

## Security

- Passwords are stored as **BCrypt** hashes, never as plain text.
- Login returns a **JWT token** (valid 24 hours). A filter checks it on every request.
- Role-based access: `/api/admin/**` is for `ROLE_ADMIN` only (others get **403**; no token gets **401**).
- The email must be verified with the OTP before the first login. Blocked users cannot log in.
- CORS allows only the React app's address.
- Every form is validated on both sides: React Hook Form in the browser and Jakarta Validation on the server.
- One error handler (`@RestControllerAdvice`) returns clear messages to the React app.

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
