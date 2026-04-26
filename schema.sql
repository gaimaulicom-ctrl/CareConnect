-- ============================================================
-- CareConnect - Complete PostgreSQL Database Schema
-- Production-ready for deployment in Mumbai/Thane and other cities
-- ============================================================

-- ── Extensions ──────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS postgis; -- For GIS/location features

-- ── Roles (RBAC) ────────────────────────────────────────────
CREATE TABLE roles (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(50) UNIQUE NOT NULL, -- super_admin, doctor, caretaker, family_member, patient
  permissions JSONB DEFAULT '[]',
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ── Users ───────────────────────────────────────────────────
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email         VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name          VARCHAR(200) NOT NULL,
  phone         VARCHAR(20) UNIQUE NOT NULL,
  role          VARCHAR(50) NOT NULL REFERENCES roles(name),
  avatar_url    TEXT,
  is_verified   BOOLEAN DEFAULT FALSE,
  is_active     BOOLEAN DEFAULT TRUE,
  city          VARCHAR(100),
  area          VARCHAR(200),
  address       TEXT,
  location      GEOGRAPHY(POINT, 4326), -- PostGIS for GPS
  otp           VARCHAR(10),
  otp_expiry    TIMESTAMPTZ,
  fcm_token     TEXT,                   -- Firebase push notifications
  last_login    TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_users_email   ON users(email);
CREATE INDEX idx_users_phone   ON users(phone);
CREATE INDEX idx_users_role    ON users(role);
CREATE INDEX idx_users_city    ON users(city);
CREATE INDEX idx_users_location ON users USING GIST(location);

-- ── Caretaker Profiles ───────────────────────────────────────
CREATE TABLE caretakers (
  id                UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  skills            TEXT[] DEFAULT '{}',          -- elder_care, bedridden_care, etc.
  languages         TEXT[] DEFAULT '{"Hindi","Marathi","English"}',
  experience_years  INTEGER DEFAULT 0,
  hourly_rate       NUMERIC(10,2),
  daily_rate        NUMERIC(10,2),
  monthly_rate      NUMERIC(10,2),
  bio               TEXT,
  certifications    TEXT[] DEFAULT '{}',
  kyc_status        VARCHAR(20) DEFAULT 'pending', -- pending, approved, rejected
  kyc_doc_url       TEXT,
  kyc_selfie_url    TEXT,
  is_kyc_verified   BOOLEAN DEFAULT FALSE,
  is_available      BOOLEAN DEFAULT TRUE,
  rating            NUMERIC(3,2) DEFAULT 0,
  total_reviews     INTEGER DEFAULT 0,
  total_bookings    INTEGER DEFAULT 0,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_caretakers_skills     ON caretakers USING GIN(skills);
CREATE INDEX idx_caretakers_kyc_status ON caretakers(kyc_status);
CREATE INDEX idx_caretakers_available  ON caretakers(is_available);
CREATE INDEX idx_caretakers_rating     ON caretakers(rating DESC);

-- ── Doctor Profiles ──────────────────────────────────────────
CREATE TABLE doctors (
  id                UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  specialization    VARCHAR(200) NOT NULL,
  qualification     VARCHAR(300),
  license_number    VARCHAR(100) UNIQUE NOT NULL,
  hospital_name     VARCHAR(300),
  consultation_fee  NUMERIC(10,2) DEFAULT 500,
  approval_status   VARCHAR(20) DEFAULT 'pending', -- pending, approved, rejected
  is_approved       BOOLEAN DEFAULT FALSE,
  rating            NUMERIC(3,2) DEFAULT 0,
  total_reviews     INTEGER DEFAULT 0,
  bio               TEXT,
  available_slots   JSONB DEFAULT '[]',            -- {"day":"Mon","from":"10:00","to":"13:00"}
  created_at        TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_doctors_specialization  ON doctors(specialization);
CREATE INDEX idx_doctors_approval_status ON doctors(approval_status);
CREATE INDEX idx_doctors_license         ON doctors(license_number);

-- ── Patients ─────────────────────────────────────────────────
CREATE TABLE patients (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id               UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE, -- Family member who manages
  name                  VARCHAR(200) NOT NULL,
  age                   INTEGER,
  gender                VARCHAR(20),
  blood_group           VARCHAR(10),
  medical_history       TEXT[] DEFAULT '{}',
  allergies             TEXT[] DEFAULT '{}',
  emergency_contact     VARCHAR(200),
  emergency_phone       VARCHAR(20),
  address               TEXT,
  location              GEOGRAPHY(POINT, 4326),
  assigned_doctor_id    UUID REFERENCES users(id),
  assigned_caretaker_id UUID REFERENCES users(id),
  is_active             BOOLEAN DEFAULT TRUE,
  created_at            TIMESTAMPTZ DEFAULT NOW(),
  updated_at            TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_patients_user_id            ON patients(user_id);
CREATE INDEX idx_patients_assigned_doctor    ON patients(assigned_doctor_id);
CREATE INDEX idx_patients_assigned_caretaker ON patients(assigned_caretaker_id);
CREATE INDEX idx_patients_location           ON patients USING GIST(location);

-- ── Bookings ─────────────────────────────────────────────────
CREATE TABLE bookings (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id       UUID NOT NULL REFERENCES patients(id),
  caretaker_id     UUID NOT NULL REFERENCES users(id),
  family_member_id UUID NOT NULL REFERENCES users(id),
  booking_type     VARCHAR(20) NOT NULL,   -- hourly, daily, monthly
  status           VARCHAR(20) DEFAULT 'pending', -- pending, accepted, ongoing, completed, cancelled
  start_date       DATE NOT NULL,
  end_date         DATE NOT NULL,
  start_time       TIME,
  end_time         TIME,
  total_hours      NUMERIC(6,2),
  total_days       INTEGER,
  total_amount     NUMERIC(12,2) NOT NULL,
  notes            TEXT,
  is_paid          BOOLEAN DEFAULT FALSE,
  geo_fence_radius NUMERIC(8,2) DEFAULT 500, -- meters
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_bookings_patient_id       ON bookings(patient_id);
CREATE INDEX idx_bookings_caretaker_id     ON bookings(caretaker_id);
CREATE INDEX idx_bookings_family_member_id ON bookings(family_member_id);
CREATE INDEX idx_bookings_status           ON bookings(status);
CREATE INDEX idx_bookings_dates            ON bookings(start_date, end_date);

-- ── Payments ─────────────────────────────────────────────────
CREATE TABLE payments (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_id        UUID REFERENCES bookings(id),
  user_id           UUID NOT NULL REFERENCES users(id),
  amount            NUMERIC(12,2) NOT NULL,
  currency          VARCHAR(10) DEFAULT 'INR',
  method            VARCHAR(50),   -- upi, card, netbanking, wallet, subscription
  status            VARCHAR(20) DEFAULT 'pending', -- pending, completed, failed, refunded
  razorpay_order_id VARCHAR(200),
  razorpay_payment_id VARCHAR(200),
  razorpay_signature  VARCHAR(500),
  plan_type         VARCHAR(50),   -- basic, premium, enterprise
  subscription_id   VARCHAR(200),
  receipt_url       TEXT,
  failure_reason    TEXT,
  metadata          JSONB DEFAULT '{}',
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_payments_booking_id ON payments(booking_id);
CREATE INDEX idx_payments_user_id    ON payments(user_id);
CREATE INDEX idx_payments_status     ON payments(status);
CREATE INDEX idx_payments_created_at ON payments(created_at DESC);

-- ── Health Logs ──────────────────────────────────────────────
CREATE TABLE health_logs (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id        UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  logged_by         UUID NOT NULL REFERENCES users(id), -- caretaker or doctor
  log_date          DATE NOT NULL DEFAULT CURRENT_DATE,
  log_time          TIME DEFAULT CURRENT_TIME,
  blood_pressure    VARCHAR(20),   -- "120/80"
  pulse             INTEGER,       -- bpm
  sugar             NUMERIC(6,2),  -- mg/dL
  temperature       NUMERIC(5,2),  -- °C
  weight            NUMERIC(6,2),  -- kg
  oxygen_saturation NUMERIC(5,2),  -- %
  notes             TEXT,
  alert_triggered   BOOLEAN DEFAULT FALSE,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_health_logs_patient_id ON health_logs(patient_id);
CREATE INDEX idx_health_logs_date       ON health_logs(log_date DESC);
CREATE INDEX idx_health_logs_logged_by  ON health_logs(logged_by);

-- ── Medicines / Reminders ────────────────────────────────────
CREATE TABLE medicines (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id       UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  prescribed_by    UUID REFERENCES users(id),
  name             VARCHAR(200) NOT NULL,
  dosage           VARCHAR(100),
  frequency        VARCHAR(100),
  times            TEXT[] DEFAULT '{}',    -- ["08:00","14:00","21:00"]
  instructions     TEXT,
  start_date       DATE,
  end_date         DATE,
  is_active        BOOLEAN DEFAULT TRUE,
  reminder_sent    BOOLEAN DEFAULT FALSE,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_medicines_patient_id ON medicines(patient_id);
CREATE INDEX idx_medicines_active     ON medicines(is_active);

-- ── Medicine Logs (Taken/Missed) ─────────────────────────────
CREATE TABLE medicine_logs (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  medicine_id UUID NOT NULL REFERENCES medicines(id) ON DELETE CASCADE,
  taken_at    TIMESTAMPTZ,
  status      VARCHAR(20), -- taken, missed, skipped
  notes       TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_medicine_logs_medicine_id ON medicine_logs(medicine_id);

-- ── Emergency Logs ───────────────────────────────────────────
CREATE TABLE emergency_logs (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id        UUID NOT NULL REFERENCES patients(id),
  triggered_by      UUID NOT NULL REFERENCES users(id),
  type              VARCHAR(50) NOT NULL, -- sos, fall_detected, geo_fence_breach, health_alert
  message           TEXT,
  location          GEOGRAPHY(POINT, 4326),
  location_address  TEXT,
  status            VARCHAR(20) DEFAULT 'active', -- active, acknowledged, resolved
  notified_family   TEXT[] DEFAULT '{}',
  notified_doctors  TEXT[] DEFAULT '{}',
  nearby_caretakers TEXT[] DEFAULT '{}',
  resolved_by       UUID REFERENCES users(id),
  resolved_at       TIMESTAMPTZ,
  resolution_notes  TEXT,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_emergency_logs_patient_id   ON emergency_logs(patient_id);
CREATE INDEX idx_emergency_logs_status       ON emergency_logs(status);
CREATE INDEX idx_emergency_logs_created_at   ON emergency_logs(created_at DESC);
CREATE INDEX idx_emergency_logs_location     ON emergency_logs USING GIST(location);

-- ── Reviews ──────────────────────────────────────────────────
CREATE TABLE reviews (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reviewer_id   UUID NOT NULL REFERENCES users(id),
  reviewee_id   UUID NOT NULL REFERENCES users(id),
  booking_id    UUID REFERENCES bookings(id),
  rating        INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment       TEXT,
  type          VARCHAR(20) NOT NULL, -- caretaker, doctor
  is_moderated  BOOLEAN DEFAULT FALSE,
  is_flagged    BOOLEAN DEFAULT FALSE,
  flag_reason   TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_reviews_reviewee_id ON reviews(reviewee_id);
CREATE INDEX idx_reviews_reviewer_id ON reviews(reviewer_id);
CREATE INDEX idx_reviews_booking_id  ON reviews(booking_id);
CREATE INDEX idx_reviews_moderated   ON reviews(is_moderated);

-- ── Notifications ────────────────────────────────────────────
CREATE TABLE notifications (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type       VARCHAR(50),     -- emergency, booking, health, medicine, payment, system
  title      VARCHAR(300),
  message    TEXT,
  data       JSONB DEFAULT '{}',
  is_read    BOOLEAN DEFAULT FALSE,
  sent_via   TEXT[] DEFAULT '{}', -- push, sms, email
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_notifications_user_id    ON notifications(user_id);
CREATE INDEX idx_notifications_is_read    ON notifications(is_read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);

-- ── GPS Tracking Logs ─────────────────────────────────────────
CREATE TABLE gps_logs (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id      UUID NOT NULL REFERENCES users(id),
  booking_id   UUID REFERENCES bookings(id),
  location     GEOGRAPHY(POINT, 4326) NOT NULL,
  accuracy     NUMERIC(8,2),      -- meters
  speed        NUMERIC(8,2),      -- km/h
  battery      INTEGER,           -- %
  is_geo_fence_breach BOOLEAN DEFAULT FALSE,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_gps_logs_user_id    ON gps_logs(user_id);
CREATE INDEX idx_gps_logs_booking_id ON gps_logs(booking_id);
CREATE INDEX idx_gps_logs_location   ON gps_logs USING GIST(location);
CREATE INDEX idx_gps_logs_created_at ON gps_logs(created_at DESC);

-- ── Video Consultations ───────────────────────────────────────
CREATE TABLE video_consultations (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id   UUID NOT NULL REFERENCES patients(id),
  doctor_id    UUID NOT NULL REFERENCES users(id),
  initiated_by UUID NOT NULL REFERENCES users(id),
  room_id      VARCHAR(200),          -- Agora/WebRTC room
  status       VARCHAR(20) DEFAULT 'scheduled', -- scheduled, ongoing, completed, missed, cancelled
  scheduled_at TIMESTAMPTZ,
  started_at   TIMESTAMPTZ,
  ended_at     TIMESTAMPTZ,
  duration_sec INTEGER,
  notes        TEXT,
  prescription TEXT,
  recording_url TEXT,
  fee          NUMERIC(10,2),
  is_paid      BOOLEAN DEFAULT FALSE,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_video_consultations_patient_id ON video_consultations(patient_id);
CREATE INDEX idx_video_consultations_doctor_id  ON video_consultations(doctor_id);
CREATE INDEX idx_video_consultations_status     ON video_consultations(status);

-- ── Audit Logs ────────────────────────────────────────────────
CREATE TABLE audit_logs (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID REFERENCES users(id),
  action     VARCHAR(200) NOT NULL,
  resource   VARCHAR(100),
  resource_id UUID,
  old_values JSONB,
  new_values JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_audit_logs_user_id    ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_resource   ON audit_logs(resource, resource_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);

-- ── Subscription Plans ────────────────────────────────────────
CREATE TABLE subscription_plans (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        VARCHAR(100) NOT NULL,  -- Basic, Premium, Enterprise
  price       NUMERIC(10,2) NOT NULL,
  interval    VARCHAR(20),            -- monthly, yearly
  features    JSONB DEFAULT '[]',
  is_active   BOOLEAN DEFAULT TRUE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ── User Subscriptions ────────────────────────────────────────
CREATE TABLE user_subscriptions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES users(id),
  plan_id         UUID NOT NULL REFERENCES subscription_plans(id),
  status          VARCHAR(20) DEFAULT 'active', -- active, cancelled, expired
  starts_at       TIMESTAMPTZ NOT NULL,
  ends_at         TIMESTAMPTZ NOT NULL,
  razorpay_sub_id VARCHAR(200),
  created_at      TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_user_subscriptions_user_id ON user_subscriptions(user_id);
CREATE INDEX idx_user_subscriptions_status  ON user_subscriptions(status);

-- ── Seed Default Roles ────────────────────────────────────────
INSERT INTO roles (name, permissions) VALUES
  ('super_admin',   '["all"]'),
  ('doctor',        '["read:patients","write:health_logs","read:bookings","write:prescriptions"]'),
  ('caretaker',     '["read:assigned_patients","write:health_logs","read:own_bookings","update:availability"]'),
  ('family_member', '["read:own_patients","write:bookings","read:health_logs","write:emergency"]'),
  ('patient',       '["read:own_health","read:own_medicines","write:emergency"]')
ON CONFLICT (name) DO NOTHING;

-- ── Seed Subscription Plans ───────────────────────────────────
INSERT INTO subscription_plans (name, price, interval, features) VALUES
  ('Basic',      999,  'monthly', '["1 Patient","5 Bookings/month","Health Logs","Email Support"]'),
  ('Premium',   2999,  'monthly', '["3 Patients","Unlimited Bookings","GPS Tracking","Video Consult","Priority Support"]'),
  ('Enterprise',7999,  'monthly', '["10 Patients","Dedicated Caretaker","Fall Detection AI","24/7 Support","Custom Reports"]')
ON CONFLICT DO NOTHING;

-- ============================================================
-- END OF SCHEMA
-- Total tables: 17
-- Total indexes: 40+
-- GIS support via PostGIS
-- UUID primary keys throughout
-- Soft deletes via is_active flags
-- Audit trail via audit_logs
-- ============================================================
