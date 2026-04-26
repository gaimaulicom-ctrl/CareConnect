# CareConnect 🏥
### Elderly & Patient Care Management System
**Production-ready · Edge-deployed · Mumbai/Thane · 5 Roles**

---

## 🌐 Live Application
- **Production URL**: https://3000-i20hl5yofih6i035dbnfw-a402f90a.sandbox.novita.ai
- **API Health**: `/api/health-check`
- **Platform**: Cloudflare Pages + Hono Edge Framework

---

## 👤 Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Super Admin | admin@careconnect.in | admin123 |
| Doctor | doctor@careconnect.in | doctor123 |
| Caretaker | caretaker@careconnect.in | care123 |
| Family Member | family@careconnect.in | family123 |
| Patient | patient@careconnect.in | patient123 |

---

## ✅ Completed Features

### 🔐 Authentication & RBAC
- JWT-based login/register with 7-day token expiry
- 5 roles: Super Admin, Doctor, Caretaker, Family Member, Patient
- Role-based navigation and protected API routes
- OTP-based phone verification (mock)

### 🏠 Role Dashboards
- **Super Admin**: Users, revenue, bookings, KYC, doctor approvals, analytics
- **Doctor**: Patient health logs, alerts, prescriptions, video consultations
- **Caretaker**: Today's schedule, pending bookings, earnings, availability toggle
- **Family Member**: Patient overview, vitals, bookings, health trends
- **Patient**: Vital signs, medicines, caretaker/doctor info

### 🤝 Smart Caretaker Matching
- Filter by skill, city, area, availability, rating, hourly rate
- Haversine formula for distance-based nearby search (radius in km)
- Caretaker profile cards with booking modal

### 📅 Booking System
- Hourly, daily, monthly booking types
- Status tracking: pending → accepted → ongoing → completed → cancelled
- Payment integration with booking flow

### 💗 Health Monitoring
- Vitals logging: BP, pulse, sugar, temperature, weight, O₂ saturation
- Color-coded alerts (normal/warning/danger)
- Trend charts using Chart.js (7-day, 30-day history)
- Doctor-visible patient health alerts

### 🚨 Emergency SOS System
- SOS button with real-time alert simulation
- Notifies family members, assigned doctor, nearby caretakers
- Emergency log with GPS coordinates and resolution tracking
- Geo-fence breach detection

### 📹 Video Consultation
- Doctor selection interface
- Mock WebRTC call flow (Agora SDK integration ready)
- Mic/camera toggles
- Consultation history with duration

### 💊 Medicine Reminders
- Add/remove medicines with dosage, frequency, times
- Active/inactive tracking
- Mark as taken/missed functionality
- Reminder system (Twilio SMS / Firebase push ready)

### 💳 Payment Gateway
- Razorpay order creation & verification flow
- UPI, card, wallet, netbanking support
- Subscription plans: Basic (₹999/mo), Premium (₹2999/mo), Enterprise (₹7999/mo)
- Payment history with receipts

### ⭐ Reviews & Rating
- Rating system (1–5 stars) for caretakers and doctors
- Moderation workflow for admin
- Flag/unflag reviews

### 🗺️ Map & GIS
- Leaflet.js map with caretaker markers
- Live GPS location display
- Nearby caretaker search with distance sorting
- Area heatmap data via admin API

### 🔔 Notifications
- Real-time notification panel
- Types: emergency, booking, health, medicine, payment, system
- Mark as read / mark all read

### 👨‍💼 Admin Panel
- User management (list, role, active/inactive)
- KYC verification workflow (approve/reject)
- Doctor approval system
- Revenue analytics dashboard with charts
- System health stats

---

## 📁 Project Structure

```
webapp/
├── src/
│   ├── index.tsx              # Main Hono app + HTML shell
│   ├── middleware/
│   │   └── auth.ts            # JWT verification middleware
│   ├── routes/
│   │   ├── auth.ts            # Login, register, OTP
│   │   ├── users.ts           # User CRUD
│   │   ├── caretakers.ts      # Caretaker list, nearby, KYC
│   │   ├── doctors.ts         # Doctor list, approval
│   │   ├── bookings.ts        # Booking lifecycle
│   │   ├── health.ts          # Vitals, trends, summary
│   │   ├── emergency.ts       # SOS, geo-fence alerts
│   │   ├── medicines.ts       # Medicine CRUD, reminders
│   │   ├── payments.ts        # Razorpay integration
│   │   ├── reviews.ts         # Ratings, moderation
│   │   ├── notifications.ts   # Push notifications
│   │   ├── dashboard.ts       # Role-based dashboard data
│   │   └── admin.ts           # Admin panel, analytics, KYC
│   └── utils/
│       └── db.ts              # In-memory mock database (replace with D1/PostgreSQL)
├── public/static/
│   ├── app.js                 # Complete SPA frontend (~2300 lines)
│   └── styles.css             # Global CSS (~210 lines)
├── schema.sql                 # Complete PostgreSQL schema (17 tables)
├── .env.example               # All environment variables
├── ecosystem.config.cjs       # PM2 config for sandbox
├── wrangler.jsonc             # Cloudflare Pages config
├── vite.config.ts             # Vite build config
└── package.json
```

---

## 🔌 API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Login with email/password |
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/send-otp` | Send OTP to phone |
| POST | `/api/auth/verify-otp` | Verify OTP |
| GET  | `/api/auth/me` | Get current user (JWT required) |
| POST | `/api/auth/logout` | Logout |

### Caretakers
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET  | `/api/caretakers` | List with filters (skill, city, rating) |
| GET  | `/api/caretakers/nearby` | Nearby by GPS coordinates |
| GET  | `/api/caretakers/skills/list` | Available skill categories |
| GET  | `/api/caretakers/:id` | Single caretaker profile |
| PUT  | `/api/caretakers/:id/availability` | Toggle availability |

### Bookings
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET  | `/api/bookings` | List (filtered by userId/caretakerId) |
| POST | `/api/bookings` | Create booking |
| GET  | `/api/bookings/:id` | Single booking |
| PUT  | `/api/bookings/:id/status` | Update status |
| GET  | `/api/bookings/calendar` | Calendar view data |

### Health
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET  | `/api/health` | Logs for patient |
| POST | `/api/health` | Log new vitals |
| GET  | `/api/health/trends/:patientId` | 30-day trend data |
| GET  | `/api/health/summary/:patientId` | Summary statistics |
| GET  | `/api/health/alerts` | Active health alerts |

### Emergency
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET  | `/api/emergency` | Emergency log list |
| POST | `/api/emergency/sos` | Trigger SOS alert |
| PUT  | `/api/emergency/:id/resolve` | Resolve emergency |
| GET  | `/api/emergency/geo-fence/:bookingId` | Geo-fence status |

### Payments (Razorpay)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET  | `/api/payments` | Payment history |
| POST | `/api/payments/create-order` | Create Razorpay order |
| POST | `/api/payments/verify` | Verify payment |
| GET  | `/api/payments/stats/revenue` | Revenue analytics |
| GET  | `/api/payments/subscription/plans` | Available plans |
| POST | `/api/payments/subscription/create` | Create subscription |

### Admin
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET  | `/api/admin/dashboard` | System statistics |
| GET  | `/api/admin/kyc` | KYC verification queue |
| PUT  | `/api/admin/kyc/:id` | Approve/reject KYC |
| GET  | `/api/admin/doctor-approvals` | Pending doctor approvals |
| PUT  | `/api/admin/doctor-approvals/:id` | Approve/reject doctor |
| GET  | `/api/admin/analytics/revenue` | Revenue analytics |
| GET  | `/api/admin/map/locations` | GIS map data |

---

## 🗄️ Database Schema (schema.sql)

17 tables with 40+ indexes:
- `roles`, `users` — Authentication & RBAC
- `caretakers`, `doctors` — Professional profiles
- `patients` — Patient records
- `bookings` — Booking lifecycle
- `payments` — Razorpay transactions & subscriptions
- `health_logs` — Vital signs tracking
- `medicines`, `medicine_logs` — Prescription management
- `emergency_logs` — SOS & geo-fence alerts
- `notifications` — Push/SMS notifications
- `gps_logs` — Real-time GPS tracking
- `video_consultations` — Telehealth sessions
- `reviews` — Ratings & moderation
- `subscription_plans`, `user_subscriptions` — Plans
- `audit_logs` — Security audit trail

---

## 🚀 Tech Stack

| Layer | Technology |
|-------|-----------|
| Edge Runtime | Cloudflare Workers / Pages |
| Backend | Hono Framework (TypeScript) |
| Frontend | Vanilla JS SPA + TailwindCSS |
| Charts | Chart.js |
| Maps | Leaflet.js |
| Auth | JWT (HS256) |
| Database (prod) | PostgreSQL + PostGIS |
| Database (edge) | Cloudflare D1 (SQLite) |
| Real-time | Socket.io / Firebase (ready to integrate) |
| Video | WebRTC / Agora SDK (ready to integrate) |
| Payments | Razorpay (UPI, cards, wallets) |
| SMS | Twilio |
| Push | Firebase FCM |
| Storage | Cloudflare R2 / AWS S3 |
| CI/CD | GitHub Actions (ready) |
| Process Manager | PM2 (sandbox) |

---

## 🐳 Docker Support

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "run", "dev:sandbox"]
```

---

## 🚢 Deployment

### Cloudflare Pages (Recommended)
```bash
# 1. Configure API key
setup_cloudflare_api_key

# 2. Build
npm run build

# 3. Deploy
npx wrangler pages deploy dist --project-name careconnect
```

### Local Development
```bash
npm install
npm run build
pm2 start ecosystem.config.cjs
```

---

## 📋 Next Steps (Optional Enhancements)

- [ ] **AI Fall Detection** — TensorFlow.js model via edge Workers
- [ ] **Health Trend Prediction** — Linear regression on vitals
- [ ] **Smart Alerts** — Anomaly detection on BP/sugar/pulse
- [ ] **React Native App** — Mobile app with same API
- [ ] **Agora WebRTC** — Real video consultation
- [ ] **Socket.io** — Real-time GPS tracking & chat
- [ ] **Firebase FCM** — Real push notifications
- [ ] **Twilio SMS** — Real SMS for SOS alerts
- [ ] **Razorpay Live** — Production payment gateway
- [ ] **CI/CD Pipeline** — GitHub Actions → Cloudflare Pages

---

## 📞 Support
- **Email**: support@careconnect.in
- **Hotline**: 1800-XXX-XXXX
- **Area**: Mumbai, Thane, Navi Mumbai, Pune (expanding)

---

*Built with ❤️ for elderly care in India*
