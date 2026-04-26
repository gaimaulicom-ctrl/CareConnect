-- ==========================================================
-- CareConnect Database Schema (PostgreSQL / Cloudflare D1)
-- Production-Ready with Indexes and Foreign Keys
-- ==========================================================

-- ── ROLES ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) UNIQUE NOT NULL,
  description TEXT,
  permissions JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT NOW()
);

INSERT INTO roles (name, description) VALUES
  ('super_admin', 'Full system access'),
  ('doctor', 'Medical professional access'),
  ('caretaker', 'Care provider access'),
  ('family_member', 'Family/relative access'),
  ('patient', 'Patient self-access')
ON CONFLICT DO NOTHING;

-- ── USERS ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(150) NOT NULL,
  phone VARCHAR(20),
  role VARCHAR(50) NOT NULL REFERENCES roles(name),
  avatar_url TEXT,
  is_verified BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  city VARCHAR(100),
  area VARCHAR(150),
  lat DECIMAL(10,7),
  lng DECIMAL(10,7),
  otp VARCHAR(10),
  otp_expiry TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_city ON users(city);
CREATE INDEX idx_users_location ON users(lat, lng);

-- ── CARETAKERS ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS caretakers (
  id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  skills JSONB DEFAULT '[]',
  experience_years INTEGER DEFAULT 0,
  hourly_rate DECIMAL(10,2),
  daily_rate DECIMAL(10,2),
  monthly_rate DECIMAL(10,2),
  kyc_status VARCHAR(20) DEFAULT 'pending' CHECK (kyc_status IN ('pending','approved','rejected')),
  kyc_documents JSONB DEFAULT '[]',
  is_available BOOLEAN DEFAULT TRUE,
  rating DECIMAL(3,2) DEFAULT 0,
  total_reviews INTEGER DEFAULT 0,
  languages JSONB DEFAULT '[]',
  bio TEXT,
  certifications JSONB DEFAULT '[]',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_caretakers_available ON caretakers(is_available);
CREATE INDEX idx_caretakers_kyc ON caretakers(kyc_status);
CREATE INDEX idx_caretakers_rating ON caretakers(rating DESC);

-- ── DOCTORS ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS doctors (
  id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  specialization VARCHAR(100),
  qualification TEXT,
  license_number VARCHAR(100) UNIQUE,
  hospital_name VARCHAR(200),
  consultation_fee DECIMAL(10,2),
  approval_status VARCHAR(20) DEFAULT 'pending' CHECK (approval_status IN ('pending','approved','rejected')),
  available_slots JSONB DEFAULT '[]',
  rating DECIMAL(3,2) DEFAULT 0,
  total_reviews INTEGER DEFAULT 0,
  bio TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_doctors_specialization ON doctors(specialization);
CREATE INDEX idx_doctors_approval ON doctors(approval_status);

-- ── PATIENTS ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS patients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  name VARCHAR(150) NOT NULL,
  age INTEGER,
  gender VARCHAR(20),
  blood_group VARCHAR(10),
  medical_history JSONB DEFAULT '[]',
  emergency_contact VARCHAR(150),
  emergency_phone VARCHAR(20),
  assigned_doctor_id UUID REFERENCES users(id),
  assigned_caretaker_id UUID REFERENCES users(id),
  address TEXT,
  lat DECIMAL(10,7),
  lng DECIMAL(10,7),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_patients_user ON patients(user_id);
CREATE INDEX idx_patients_doctor ON patients(assigned_doctor_id);
CREATE INDEX idx_patients_caretaker ON patients(assigned_caretaker_id);

-- ── BOOKINGS ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES patients(id),
  caretaker_id UUID NOT NULL REFERENCES users(id),
  family_member_id UUID NOT NULL REFERENCES users(id),
  type VARCHAR(20) NOT NULL CHECK (type IN ('hourly','daily','monthly')),
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending','accepted','ongoing','completed','cancelled')),
  start_date DATE NOT NULL,
  end_date DATE,
  start_time TIME,
  end_time TIME,
  total_amount DECIMAL(10,2) NOT NULL,
  is_paid BOOLEAN DEFAULT FALSE,
  payment_id VARCHAR(100),
  address TEXT,
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_bookings_status ON bookings(status);
CREATE INDEX idx_bookings_patient ON bookings(patient_id);
CREATE INDEX idx_bookings_caretaker ON bookings(caretaker_id);
CREATE INDEX idx_bookings_family ON bookings(family_member_id);
CREATE INDEX idx_bookings_dates ON bookings(start_date, end_date);

-- ── HEALTH LOGS ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS health_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES patients(id),
  caretaker_id UUID REFERENCES users(id),
  doctor_id UUID REFERENCES users(id),
  bp VARCHAR(20),
  sugar DECIMAL(6,2),
  pulse INTEGER,
  temperature DECIMAL(5,2),
  weight DECIMAL(6,2),
  oxygen_saturation DECIMAL(5,2),
  notes TEXT,
  log_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_health_logs_patient ON health_logs(patient_id);
CREATE INDEX idx_health_logs_date ON health_logs(log_date DESC);

-- ── EMERGENCY LOGS ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS emergency_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES patients(id),
  triggered_by UUID NOT NULL REFERENCES users(id),
  type VARCHAR(30) NOT NULL CHECK (type IN ('sos','fall','abnormal_vitals')),
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active','acknowledged','resolved')),
  notified_contacts JSONB DEFAULT '[]',
  location_lat DECIMAL(10,7),
  location_lng DECIMAL(10,7),
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  resolved_at TIMESTAMP
);

CREATE INDEX idx_emergency_patient ON emergency_logs(patient_id);
CREATE INDEX idx_emergency_status ON emergency_logs(status);

-- ── MEDICINES ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS medicines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES patients(id),
  name VARCHAR(200) NOT NULL,
  dosage VARCHAR(100),
  frequency VARCHAR(50),
  reminder_times JSONB DEFAULT '[]',
  start_date DATE,
  end_date DATE,
  prescribed_by UUID REFERENCES users(id),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_medicines_patient ON medicines(patient_id);
CREATE INDEX idx_medicines_active ON medicines(is_active);

-- ── MEDICINE LOGS ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS medicine_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  medicine_id UUID NOT NULL REFERENCES medicines(id),
  patient_id UUID NOT NULL REFERENCES patients(id),
  scheduled_time TIME,
  taken_at TIMESTAMP,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending','taken','missed')),
  log_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ── PAYMENTS ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID REFERENCES bookings(id),
  user_id UUID NOT NULL REFERENCES users(id),
  amount DECIMAL(12,2) NOT NULL,
  currency VARCHAR(10) DEFAULT 'INR',
  method VARCHAR(30) CHECK (method IN ('upi','card','wallet','netbanking')),
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending','completed','failed','refunded')),
  razorpay_order_id VARCHAR(100),
  razorpay_payment_id VARCHAR(100),
  plan VARCHAR(30) CHECK (plan IN ('basic','premium','emergency')),
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_payments_user ON payments(user_id);
CREATE INDEX idx_payments_status ON payments(status);
CREATE INDEX idx_payments_booking ON payments(booking_id);

-- ── REVIEWS ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reviewer_id UUID NOT NULL REFERENCES users(id),
  reviewer_name VARCHAR(150),
  target_id UUID NOT NULL,
  target_type VARCHAR(20) NOT NULL CHECK (target_type IN ('caretaker','doctor')),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  is_moderated BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_reviews_target ON reviews(target_id, target_type);
CREATE INDEX idx_reviews_reviewer ON reviews(reviewer_id);

-- ── NOTIFICATIONS ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(30) CHECK (type IN ('booking','payment','emergency','health','medicine','system')),
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON notifications(user_id, is_read);
CREATE INDEX idx_notifications_type ON notifications(type);

-- ── TRIGGERS: Auto-update timestamps ─────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = NOW(); RETURN NEW; END; $$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_bookings_updated BEFORE UPDATE ON bookings FOR EACH ROW EXECUTE FUNCTION update_updated_at();
