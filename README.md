# JWT Authentication Backend

A production-inspired Node.js authentication system built with Express, MongoDB, JWT, and email verification.

## Features

- User Registration
- User Login
- Email Verification (OTP)
- JWT Authentication
- Access Token & Refresh Token
- Refresh Token Rotation
- Session Management
- Logout (Single Device)
- Logout from All Devices
- Password Hashing with bcrypt
- OTP Hashing with SHA-256
- HTTP-only Cookies
- Protected Routes
- Email Service using Nodemailer

---

## Tech Stack

- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT (jsonwebtoken)
- bcrypt
- crypto
- Nodemailer
- cookie-parser

---

## Authentication Flow

### Registration

```
Register
    ↓
Validate Input
    ↓
Check Existing User
    ↓
Hash Password
    ↓
Create User (isVerified = false)
    ↓
Generate OTP
    ↓
Hash OTP
    ↓
Store OTP
    ↓
Send OTP Email
```

---

### Email Verification

```
User enters OTP
      ↓
Hash OTP
      ↓
Find OTP
      ↓
Check Expiry
      ↓
Update isVerified = true
      ↓
Delete OTPs
```

---

### Login

```
Validate Credentials
      ↓
Find User
      ↓
Compare Password
      ↓
Generate Refresh Token
      ↓
Hash Refresh Token
      ↓
Create Session
      ↓
Generate Access Token
      ↓
Send Refresh Token Cookie
      ↓
Return Access Token
```

---

### Refresh Token

```
Receive Refresh Token
      ↓
Verify JWT
      ↓
Find Active Session
      ↓
Generate New Access Token
      ↓
Generate New Refresh Token
      ↓
Update Session
      ↓
Send New Cookie
```

---

### Logout

```
Receive Refresh Token
      ↓
Verify JWT
      ↓
Find Active Session
      ↓
Revoke Session
      ↓
Clear Cookie
```

---

### Logout From All Devices

```
Receive Refresh Token
      ↓
Verify JWT
      ↓
Find User
      ↓
Revoke All Sessions
      ↓
Clear Cookie
```

---

## Security Features

- Password hashing using bcrypt
- OTP hashing using SHA-256
- Refresh Token hashing before database storage
- HTTP-only cookies
- Secure cookies
- SameSite protection
- Session tracking
- Refresh Token Rotation
- Email verification
- Session revocation
- Optional Access Token Blacklisting

---

## Database Models

### User

- username
- email
- password
- isVerified
- timestamps

### Session

- user
- refreshTokenHash
- ip
- userAgent
- revoked
- timestamps

### OTP

- email
- user
- otpHash
- expiresAt
- timestamps

---

## API Endpoints

| Method | Endpoint | Description |
|---------|----------|-------------|
| POST | /register | Register user |
| POST | /verify-email | Verify email using OTP |
| POST | /login | Login user |
| GET | /me | Get current user |
| POST | /refresh-token | Generate new access token |
| POST | /logout | Logout current device |
| POST | /logout-all | Logout from all devices |

---

## Environment Variables

```env
PORT=
MONGO_URI=

JWT_SECRET=

EMAIL=
EMAIL_PASSWORD=

CLIENT_URL=
```

---

## Future Improvements
 
- Forgot Password
- Reset Password
- Rate Limiting
- Access Token Blacklisting
- Role-Based Authorization
- Two-Factor Authentication (2FA)
- MongoDB Transactions
- Redis Session Store
- OAuth (Google/GitHub Login)

---

## Learning Objectives

This project demonstrates:

- JWT Authentication
- Stateful Session Management
- Refresh Token Rotation
- Email Verification
- Secure Password Storage
- Cookie-based Authentication
- Express Middleware
- Mongoose Relationships
- Authentication Best Practices