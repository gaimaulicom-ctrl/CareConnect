# CareConnect — Elderly & Patient Care Management System

> Production-ready full-stack platform connecting families with verified caretakers and specialist doctors for elderly care management.

## 🌐 Live Demo
**App URL:** https://3000-i20hl5yofih6i035dbnfw-a402f90a.sandbox.novita.ai

## 🔑 Demo Login Credentials

| Role | Email | Password |
|------|-------|----------|
| Super Admin | admin@careconnect.in | admin123 |
| Family Member | family@careconnect.in | family123 |
| Doctor | doctor@careconnect.in | doctor123 |
| Caretaker (Aaya) | caretaker@careconnect.in | care123 |
| Patient | patient@careconnect.in | patient123 |

---

## ✅ Completed Features

### 👥 Authentication & Roles
- JWT-based login/register with OTP verification
- 5 roles: Super Admin, Doctor, Caretaker, Family Member, Patient
- Role-based dashboards and access control
- Password reset with OTP

### 🧠 Smart Matching Engine
- Location-based caretaker search (Haversine formula)
- Filter by skills, city, availability, rating, price
- Nearby caretakers within configurable radius

### 📅 Booking System
- Hourly / Daily / Monthly booking types
- Auto cost calculation based on caretaker rates
- Status flow: pending → accepted → ongoing → completed / cancelled
- Calendar events per user

### ❤️ Health Monitoring
- Daily vitals: BP, Sugar, Pulse, Temperature, SpO2, Weight
- Abnormal vitals auto-detection with alerts
- 14-day trend charts (Chart.js)
- AI-based health trend prediction
- Doctor access to patient logs

### 🚨 Emergency SOS
- One-click SOS button with confirmation
- Notifies family, doctor, caretaker simultaneously
- Emergency log with acknowledge/resolve workflow
- GPS location capture

### 💊 Medicine Reminders
- Add medicines with dosage, frequency, times
- Active/inactive toggle
- Caretaker gets reminders for assigned patients

### 💳 Payments (Razorpay Demo)
- Create payment orders (UPI/Card/Wallet)
- Verify & mark bookings as paid
- Subscription plans: Basic ₹999 / Premium ₹2,999 / Emergency ₹4,999
- Transaction history with revenue analytics

### ⭐ Reviews & Ratings
- Rate caretakers and doctors (1-5 stars)
- Comment system with admin moderation
- Duplicate review prevention
- Auto-update avg rating

### 📊 Admin Panel
- User management (CRUD, deactivate)
- Caretaker KYC verification (approve/reject)
- Doctor approval system
- Booking analytics
- Revenue dashboard
- Complaint management

### 🗺️ GIS Map View
- Leaflet map with caretaker & patient markers
- Color-coded availability status
- Nearest caretaker list with distance
- Interactive popups

### 📱 Role-Based Dashboards
- **Admin**: Stats, KYC queue, revenue charts, activity feed
- **Family**: Patient vitals cards, booking status, quick actions
- **Doctor**: Assigned patients, health alerts, vitals overview
- **Caretaker**: Today's schedule, pending requests, medicine reminders
- **Patient**: Vitals, medicines, SOS panel, assigned doctor/caretaker

---

## 🗂️ Project Structure

```
careconnect/
├── src/
│   ├── index.tsx              # Main Hono app + HTML shell
│   ├── routes/
│   │   ├── auth.ts            # Login, register, OTP, password reset
│   │   ├── users.ts           # User CRUD
│   │   ├── caretakers.ts      # Browse, filter, nearby matching
│   │   ├── doctors.ts         # Doctor listing, approval, slots
│   │   ├── bookings.ts        # Booking lifecycle management
│   │   ├── health.ts          # Vitals logging, trends, AI insights
│   │   ├── emergency.ts       # SOS, acknowledge, resolve
│   │   ├── medicines.ts       # Medicine management, reminders
│   │   ├── payments.ts        # Razorpay orders, verify, revenue
│   │   ├── reviews.ts         # Review CRUD, rating updates
│   │   ├── admin.ts           # Admin panel, KYC, GIS, analytics
│   │   ├── notifications.ts   # Notification management
│   │   └── dashboard.ts       # Role-specific dashboard data
│   ├── middleware/
│   │   └── auth.ts            # JWT auth + RBAC middleware
│   └── utils/
│       ├── db.ts              # In-memory data store (seed data)
│       └── jwt.ts             # Token creation, password hashing
├── public/static/
│   ├── app.js                 # Full SPA frontend (~2300 lines)
│   └── styles.css             # Complete design system CSS
├── wrangler.jsonc             # Cloudflare Pages config
├── vite.config.ts             # Vite build config
└── ecosystem.config.cjs       # PM2 config for sandbox
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/login | Login |
| POST | /api/auth/register | Register |
| POST | /api/auth/verify-otp | Verify OTP |
| POST | /api/auth/forgot-password | Send reset OTP |
| POST | /api/auth/reset-password | Reset password |
| GET | /api/caretakers | List caretakers (filtered) |
| GET | /api/caretakers/nearby | Geo-based matching |
| GET | /api/doctors | List doctors |
| POST | /api/bookings | Create booking |
| PUT | /api/bookings/:id/status | Update status |
| GET | /api/bookings/calendar/:userId | Calendar view |
| POST | /api/health | Log vitals |
| GET | /api/health/trends/:patientId | Vitals charts data |
| POST | /api/emergency/sos | Trigger SOS |
| GET | /api/medicines/reminders/:patientId | Due reminders |
| POST | /api/payments/create-order | Razorpay order |
| POST | /api/payments/verify | Payment verification |
| POST | /api/reviews | Submit review |
| GET | /api/admin/dashboard | Admin stats |
| PUT | /api/admin/kyc/:id | Approve/reject KYC |
| GET | /api/admin/map/locations | GIS map data |
| GET | /api/dashboard/family/:userId | Family dashboard |
| GET | /api/dashboard/doctor/:userId | Doctor dashboard |
| GET | /api/dashboard/caretaker/:userId | Caretaker dashboard |
| GET | /api/dashboard/patient/:userId | Patient dashboard |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Cloudflare Workers (Edge) |
| Framework | Hono v4 |
| Frontend | Vanilla JS SPA |
| Styling | Tailwind CSS (CDN) |
| Charts | Chart.js |
| Maps | Leaflet.js |
| Alerts | SweetAlert2 |
| Icons | Font Awesome 6 |
| Build | Vite + @hono/vite-build |
| Deploy | Cloudflare Pages |

---

## 🚀 Running Locally

```bash
# Install dependencies
npm install

# Build
npm run build

# Start with PM2
pm2 start ecosystem.config.cjs

# Test
curl http://localhost:3000/api/health-check
```

## 📦 Production Deploy

```bash
# Setup Cloudflare API key first (Deploy tab)
setup_cloudflare_api_key

# Create project
npx wrangler pages project create careconnect --production-branch main

# Deploy
npm run build && npx wrangler pages deploy dist --project-name careconnect
```

---

## 🎯 Cities Supported
Mumbai · Thane · Navi Mumbai · Pune · Delhi

## 📞 Emergency Numbers
- **SOS:** In-app one-tap button
- **Ambulance:** 108
- **Police:** 100

---
**Made with ❤️ for elderly care in India | CareConnect v1.0.0**
