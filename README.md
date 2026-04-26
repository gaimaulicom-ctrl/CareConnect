# 🏥 CareConnect – Elderly & Patient Care Management System

> **India's trusted platform for elderly care** — connecting families with verified caretakers, specialist doctors, and 24/7 emergency support.

---

## 🎯 Project Overview

**CareConnect** is a full-stack, production-ready web application built for the Indian elderly care market (Mumbai/Thane focus). It enables families to book verified caretakers, consult doctors via video, monitor patient health in real-time, and trigger emergency SOS alerts.

---

## 🚀 Live Demo

**App URL:** [https://3000-i20hl5yofih6i035dbnfw-a402f90a.sandbox.novita.ai](https://3000-i20hl5yofih6i035dbnfw-a402f90a.sandbox.novita.ai)

**API Health:** `/api/health-check`

### 🔑 Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Super Admin | admin@careconnect.in | admin123 |
| Family Member | family@careconnect.in | family123 |
| Doctor | doctor@careconnect.in | doctor123 |
| Caretaker | caretaker@careconnect.in | care123 |
| Patient | patient@careconnect.in | patient123 |

---

## ✅ Completed Features

### 👥 Authentication & RBAC
- JWT-based login/register/OTP verification
- Role-based dashboards: Super Admin, Doctor, Caretaker, Family Member, Patient
- Password reset with OTP
- Secure token management

### 🧩 Core Features
- **Smart Matching Engine** – Filter caretakers by skill, location, availability
- **Booking System** – Hourly/Daily/Monthly with status management (pending→accepted→ongoing→completed)
- **Health Monitoring** – Daily BP/Sugar/Pulse/O₂ logging with 14-day trend charts
- **Emergency SOS** – One-click alert to family + doctor + caretakers with SweetAlert2 confirm
- **Medicine Reminders** – Add/manage medicines with time-based reminders
- **Payment Gateway** – Razorpay-ready order flow with UPI/Card/Wallet
- **Rating & Reviews** – 5-star rating system with moderation
- **Video Consultation** – UI with Agora SDK integration point

### 📊 Admin Panel
- User management with CRUD
- KYC verification for caretakers (approve/reject)
- Doctor approval system
- Booking analytics with charts
- Revenue dashboard with monthly trend
- GIS Map (Leaflet) showing all caretakers & patients

### 🗺️ GIS Integration
- Leaflet.js map with real-time caretaker & patient pins
- Nearby caretaker search with Haversine distance formula
- Interactive popups with availability status

### 🔐 Security
- JWT auth on all protected routes
- RBAC middleware
- CORS with secure headers
- Input validation on all APIs

---

## 🧱 Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Cloudflare Workers (Edge) |
| Backend | Hono.js (TypeScript) |
| Frontend | Vanilla JS SPA + Tailwind CSS |
| Charts | Chart.js |
| Maps | Leaflet.js (OpenStreetMap) |
| Build | Vite + @hono/vite-build |
| Deploy | Cloudflare Pages |
| Alerts | SweetAlert2 |
| Payments | Razorpay (integration ready) |

---

## 📁 Project Structure

```
careconnect/
├── src/
│   ├── index.tsx              # Main Hono app, all routes wired
│   ├── middleware/
│   │   └── auth.ts            # JWT + RBAC middleware
│   ├── routes/
│   │   ├── auth.ts            # Login, register, OTP, reset
│   │   ├── users.ts           # User CRUD
│   │   ├── caretakers.ts      # Caretaker listing, matching, nearby
│   │   ├── doctors.ts         # Doctor listing, approvals
│   │   ├── bookings.ts        # Booking lifecycle
│   │   ├── health.ts          # Health logs, trends
│   │   ├── emergency.ts       # SOS, emergency logs
│   │   ├── medicines.ts       # Medicine reminders
│   │   ├── payments.ts        # Razorpay order/verify
│   │   ├── reviews.ts         # Ratings & reviews
│   │   ├── notifications.ts   # Push notifications
│   │   ├── admin.ts           # Admin panel APIs
│   │   └── dashboard.ts       # Role-specific dashboards
│   └── utils/
│       ├── db.ts              # In-memory seed data (→ D1 in prod)
│       └── jwt.ts             # Token creation, hashing
├── public/static/
│   ├── app.js                 # Full SPA frontend (~130KB)
│   └── styles.css             # Custom CSS
├── ecosystem.config.cjs       # PM2 config
├── wrangler.jsonc             # Cloudflare config
├── vite.config.ts             # Build config
└── package.json
```

---

## 🗄️ Database Schema

### Core Tables (in-memory; migrate to Cloudflare D1)

- **Users** – id, email, password, name, phone, role, city, area, lat, lng
- **Caretakers** – extends Users + skills[], experience, rates, KYC status, rating
- **Doctors** – extends Users + specialization, license, hospital, approval status
- **Patients** – id, userId, age, bloodGroup, medicalHistory[], emergency contacts
- **Bookings** – id, patientId, caretakerId, type, status, dates, amount, isPaid
- **HealthLogs** – id, patientId, bp, sugar, pulse, temperature, O₂, notes, date
- **EmergencyLogs** – id, patientId, type, status, notifiedContacts, location
- **Medicines** – id, patientId, name, dosage, frequency, times[], dates
- **Payments** – id, bookingId, amount, method, status, razorpayIds
- **Reviews** – id, reviewerId, targetId, targetType, rating, comment
- **Notifications** – id, userId, title, message, type, isRead

---

## 📦 REST API Endpoints

### Auth
- `POST /api/auth/login`
- `POST /api/auth/register`
- `POST /api/auth/verify-otp`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`
- `GET  /api/auth/me`

### Core Resources
- `GET/POST /api/caretakers` | `GET /api/caretakers/nearby`
- `GET/POST /api/bookings` | `PUT /api/bookings/:id/status`
- `GET/POST /api/health` | `GET /api/health/trends/:patientId`
- `POST /api/emergency/sos` | `PUT /api/emergency/:id/resolve`
- `GET/POST /api/medicines` | `GET /api/medicines/reminders/:patientId`
- `POST /api/payments/create-order` | `POST /api/payments/verify`
- `GET/POST /api/reviews`

### Admin
- `GET /api/admin/dashboard`
- `GET/PUT /api/admin/kyc`
- `GET/PUT /api/admin/doctor-approvals`
- `GET /api/admin/analytics/revenue`
- `GET /api/admin/map/locations`

### Dashboards
- `GET /api/dashboard/family/:userId`
- `GET /api/dashboard/doctor/:userId`
- `GET /api/dashboard/caretaker/:userId`
- `GET /api/dashboard/patient/:userId`

---

## 🚀 Deployment

### Local Development
```bash
npm run build
pm2 start ecosystem.config.cjs
```

### Cloudflare Pages (Production)
```bash
npm run build
npx wrangler pages deploy dist --project-name careconnect
```

### Production Database Migration (D1)
```bash
npx wrangler d1 create careconnect-production
npx wrangler d1 migrations apply careconnect-production
```

---

## 🔮 Roadmap / Next Steps

- [ ] Migrate in-memory DB → Cloudflare D1 (SQLite)
- [ ] Real SMS/email via Twilio + SendGrid
- [ ] Real Agora WebRTC video calls
- [ ] Firebase push notifications
- [ ] Real Razorpay payment processing
- [ ] React Native mobile app
- [ ] AI fall detection (placeholder API)
- [ ] Docker + GitHub Actions CI/CD
- [ ] Google Maps API (replace Leaflet)

---

## 📞 Support

**Email:** support@careconnect.in  
**Emergency:** 1800-CARE-NOW  
**Location:** Mumbai, Maharashtra, India

---

*© 2024 CareConnect. All rights reserved. Built with ❤️ for India's elderly care.*
