# Paw Friends: free pet adoption website (full stack)

React front end + Java Spring Boot back end + MySQL database. Adoption is free: there are no payments anywhere.

| Part | Folder | Runs on |
|---|---|---|
| Back end (Spring Boot 4, Java 17) | `pawfriends-backend` | http://localhost:8085 |
| Front end (React 19 + Vite + Bootstrap 5) | `pawfriends-frontend` | http://localhost:5175 |
| Database (MySQL 8) | `pawfriends_db` (created automatically) | localhost:3306 |

## How to run

### 1. Back end in STS (Spring Tool Suite) or Eclipse
1. File → Import → Maven → Existing Maven Projects → choose `pawfriends-backend` → Finish.
2. Copy `secret.properties.example` to `secret.properties` (same folder as `pom.xml`) and fill in:
   - `spring.datasource.password` = your MySQL root password
   - `spring.mail.username` / `spring.mail.password` = the Gmail that sends the OTP emails (see below)
3. Right-click `PawFriendsApplication.java` → Run As → Spring Boot App.
4. The first start creates the database, all 9 tables and the sample data. The console prints
   `Paw Friends: sample data ready. Admin login: vineet@gmail.com / Vineet@123`.

Without STS: `cd pawfriends-backend` then `mvnw spring-boot:run`.

### 2. Front end
```
cd pawfriends-frontend
npm install
npm run dev
```
Open http://localhost:5175

## Logins (pattern: Name → name@gmail.com → Name@123)
| Role | Email | Password |
|---|---|---|
| Admin | vineet@gmail.com | Vineet@123 |
| User | amit@gmail.com | Amit@123 |
| User | priya@gmail.com | Priya@123 |
| User | rohit@gmail.com, sneha@..., pooja@..., karan@..., neha@..., suresh@..., anjali@... | Name@123 |

Sample accounts are marked `demoAccount`, so no real email is sent to them. A new account you register
with a real email gets real emails.

## Real email OTP (Gmail)
1. Use any Gmail (a new one like `pawfriends.otp@gmail.com` is best).
2. Google Account → Security → turn on **2-Step Verification**.
3. Security → **App passwords** → app name "Paw Friends" → Create. Google shows a 16-letter password.
4. Put the Gmail and that password in `secret.properties`. Restart the back end.
5. Register with a real email: the 6-digit code arrives in the inbox (check spam the first time).

If `spring.mail.username` is empty, the code is printed in the console instead
(`======== OTP for x@y.com (VERIFY_EMAIL): 123456 ========`), so the app still works for testing.

## What the app does
- **Visitors:** browse pets (search, type, city, gender, sort), pet details, Adopted Pets page, happy stories,
  how it works, care tips, FAQ, about, contact form, share a pet on WhatsApp / copy link.
- **Register:** real email OTP (6 digits, valid 10 minutes, 5 tries, resend after 60 s). Forgot password sends a reset code by email.
- **Users:** adoption request form (why, home type, experience, phone, address; max 3 pending), My Requests with a
  tracking timeline and cancel, favourites (heart), notifications (bell), dashboard, profile edit, change password,
  rehome a pet (with photo upload, goes to admin review), pets I listed, write a happy story after adopting.
- **"Already requested" tag:** a pet someone already asked for shows a small tag with the count on the card and the details page.
- **Admin:** dashboard (counts + pets by type), pets (add / edit / delete, photo upload), listings to review
  (approve / reject), adoption requests (approve / reject with a note; approving one request auto-rejects the
  others for that pet and moves the pet to Adopted), users (block / unblock), categories, contact messages, stories.
- **Emails sent:** OTP, welcome, request received, approved, rejected, password changed (real inboxes only).

## Database tables (MySQL, created by JPA)
`users`, `category`, `pet`, `adoption_request`, `favorite`, `otp_code`, `story`, `notification`, `contact_message`

## Pages (39)
Home, Pets, Pet details, Adopted, Stories, About, How it works, Care tips, FAQ, Privacy, Contact, Rehome, Login,
Register, Verify email (OTP), Forgot password, Reset password, Dashboard, Adopt form, My requests, Request details,
Favourites, Notifications, Profile, Change password, My pets, Write story, 404,
Admin: Dashboard, Pets, Add pet, Edit pet, Listings to review, Requests, Request details, Users, Categories, Messages, Stories.

## API (prefix `/api`)
`POST auth/register, auth/verify-email, auth/resend-code, auth/login, auth/forgot-password, auth/reset-password` ·
`GET/PUT me, PUT me/password` · `GET pets, pets/{id}, pets/adopted, pets/mine, POST pets, POST upload, GET categories, stats` ·
`POST requests, GET requests/my, requests/{id}, PUT requests/{id}/cancel` · `GET favorites, favorites/ids, POST favorites/{petId}` ·
`GET/POST stories` · `GET notifications, notifications/count, PUT notifications/seen` · `POST contact` ·
Admin: `GET/POST admin/pets, PUT/DELETE admin/pets/{id}, PUT admin/pets/{id}/approve|reject, GET admin/requests,
PUT admin/requests/{id}/approve|reject, GET admin/users, PUT admin/users/{id}/toggle-active, POST/PUT admin/categories,
GET admin/messages, PUT admin/messages/{id}/seen, DELETE admin/messages/{id}, DELETE admin/stories/{id}`
