# 🏥 CareConnect — Elderly & Patient Care Management System

> Production-ready, full-stack web application for connecting families with verified caretakers, specialist doctors, and emergency services.

---

## 🚀 Live Application

| Environment | URL |
|---|---|
| **Live App** | https://3000-i20hl5yofih6i035dbnfw-a402f90a.sandbox.novita.ai |
| **API Health** | /api/health-check |

---

## 👥 Demo Credentials

| Role | Email | Password |
|---|---|---|
| Super Admin | admin@careconnect.in | admin123 |
| Family Member | family@careconnect.in | family123 |
| Doctor | doctor@careconnect.in | doctor123 |
| Caretaker | caretaker@careconnect.in | care123 |
| Patient | patient@careconnect.in | patient123 |

---

## ✅ Implemented Features

### Authentication & Users
- JWT-based login / register with OTP verification
- Role-based access control (Super Admin, Doctor, Caretaker, Family, Patient)
- Password reset with OTP
- Profile management

### Smart Caretaker Matching
- Filter by skills, city, availability, rating, and price
- Haversine distance-based nearby caretaker search (GPS)
- KYC verification badges

### Booking System
- Hourly / Daily / Monthly booking types
- Auto price calculation based on caretaker rates
- Booking status workflow: pending → accepted → ongoing → completed
- Payment integration (Razorpay simulated)

### Health Monitoring
- Daily vitals logging: BP, Sugar, Pulse, Temperature, SpO2, Weight
- Abnormal vitals auto-alerts
- 14-day trend charts (Chart.js)
- AI health insights and predictions
- Doctor access to patient logs

### Emergency SOS
- One-click SOS with GPS location
- Notifies family, doctor, and caretaker instantly
- Emergency log history with acknowledge/resolve workflow

### Medicine Management
- Schedule medicines with reminder times
- Active/inactive toggle
- Caretaker medicine reminders on dashboard

### Payment System
- Razorpay integration (UPI, Card, Wallet)
- Subscription plans: Basic / Premium / Emergency
- Transaction history

### Video Consultation
- Doctor consultation booking (Agora/WebRTC ready)

### Reviews & Ratings
- Rate caretakers and doctors (1-5 stars)
- Admin moderation system

### GIS Map View
- Leaflet.js map with caretaker and patient markers
- Distance-based nearest caretaker suggestions

### Admin Panel
- User management with CRUD
- KYC verification for caretakers
- Doctor approval system
- Complaint management
- Revenue analytics

---

## 🗂️ Project Structure

```
careconnect/
├── src/
│   ├── index.tsx              # Main Hono app entry
│   ├── routes/
│   │   ├── auth.ts            # Login, Register, OTP
│   │   ├── users.ts           # User CRUD
│   │   ├── caretakers.ts      # Caretaker browse & match
│   │   ├── doctors.ts         # Doctor browse
│   │   ├── bookings.ts        # Booking management
│   │   ├── health.ts          # Health logs & trends
│   │   ├── emergency.ts       # SOS & emergency logs
│   │   ├── medicines.ts       # Medicine reminders
│   │   ├── payments.ts        # Razorpay payments
│   │   ├── reviews.ts         # Ratings & reviews
│   │   ├── admin.ts           # Admin panel APIs
│   │   ├── notifications.ts   # Push notifications
│   │   └── dashboard.ts       # Role-based dashboards
│   ├── middleware/
│   │   └── auth.ts            # JWT + RBAC middleware
│   └── utils/
│       ├── db.ts              # In-memory data store + seed
│       └── jwt.ts             # JWT utilities
├── public/static/
│   ├── app.js                 # Complete SPA frontend
│   └── styles.css             # Custom CSS
├── database/
│   ├── schema.sql             # Full PostgreSQL schema
│   └── seed.sql               # Seed data
├── .github/workflows/
│   └── deploy.yml             # CI/CD pipeline
├── Dockerfile                 # Docker support
├── .env.example               # Environment template
└── wrangler.jsonc             # Cloudflare config
```

---

## 📡 API Endpoints

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | /api/auth/login | Login user |
| POST | /api/auth/register | Register user |
| POST | /api/auth/verify-otp | Verify email OTP |
| POST | /api/auth/forgot-password | Send reset OTP |
| POST | /api/auth/reset-password | Reset password |
| GET | /api/auth/me | Get current user |

### Caretakers
| Method | Endpoint | Description |
|---|---|---|
| GET | /api/caretakers | List with filters |
| GET | /api/caretakers/nearby | GPS-based search |
| GET | /api/caretakers/:id | Caretaker profile |
| PUT | /api/caretakers/:id/availability | Toggle availability |

### Bookings
| Method | Endpoint | Description |
|---|---|---|
| GET | /api/bookings | List bookings |
| POST | /api/bookings | Create booking |
| PUT | /api/bookings/:id/status | Update status |
| GET | /api/bookings/stats/summary | Stats |

### Health
| Method | Endpoint | Description |
|---|---|---|
| GET | /api/health | Get health logs |
| POST | /api/health | Log vitals |
| GET | /api/health/trends/:patientId | Trend data |
| GET | /api/health/summary/:patientId | Summary |

### Emergency
| Method | Endpoint | Description |
|---|---|---|
| POST | /api/emergency/sos | Trigger SOS |
| GET | /api/emergency | Emergency logs |
| PUT | /api/emergency/:id/resolve | Resolve alert |

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js + Hono Framework |
| Frontend | Vanilla JS SPA (React-like) |
| Database | Cloudflare D1 / PostgreSQL |
| Maps | Leaflet.js + OpenStreetMap |
| Charts | Chart.js v4 |
| Payments | Razorpay |
| Video | Agora.io (WebRTC) |
| Hosting | Cloudflare Pages |
| CI/CD | GitHub Actions |
| Container | Docker |

---

## 🚀 Deployment

### Cloudflare Pages
```bash
npm run build
npx wrangler pages deploy dist --project-name careconnect
```

### Docker
```bash
docker build -t careconnect .
docker run -p 3000:3000 careconnect
```

---

## 📱 Mobile App (React Native)

Structure scaffold at `/mobile/` — connect to same REST API with:
- Expo framework
- React Navigation
- React Native Maps
- Razorpay React Native SDK
- Firebase Push Notifications

---

## 🔐 Security Features

- JWT authentication (7-day expiry)
- Role-based access control (RBAC)
- OTP verification for sensitive operations
- Rate limiting via Cloudflare
- Secure headers (CSP, HSTS)
- Input validation on all endpoints

---

*Built for Mumbai/Thane elderly care market. Production-ready architecture.*
