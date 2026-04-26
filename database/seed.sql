-- CareConnect Seed Data for Development/Testing

-- Insert Roles
INSERT INTO roles (name, description) VALUES
  ('super_admin', 'Full system access'),
  ('doctor', 'Medical professional'),
  ('caretaker', 'Care provider'),
  ('family_member', 'Family member'),
  ('patient', 'Patient')
ON CONFLICT DO NOTHING;

-- Insert Users (passwords are bcrypt hashed, raw: 'password123')
INSERT INTO users (id, email, password_hash, name, phone, role, city, area, lat, lng, is_verified) VALUES
  ('00000001-0000-0000-0000-000000000001','admin@careconnect.in','$2b$10$hash','Rajesh Sharma','9876543210','super_admin','Mumbai','Andheri West',19.1196,72.8465,true),
  ('00000001-0000-0000-0000-000000000002','family@careconnect.in','$2b$10$hash','Priya Mehta','9876543211','family_member','Mumbai','Bandra West',19.0596,72.8295,true),
  ('00000001-0000-0000-0000-000000000003','doctor@careconnect.in','$2b$10$hash','Dr. Suresh Patel','9876543212','doctor','Mumbai','Thane West',19.2183,72.9781,true),
  ('00000001-0000-0000-0000-000000000004','caretaker@careconnect.in','$2b$10$hash','Sunita Devi','9876543213','caretaker','Mumbai','Kurla',19.0726,72.8888,true),
  ('00000001-0000-0000-0000-000000000005','patient@careconnect.in','$2b$10$hash','Ramesh Kumar','9876543214','patient','Mumbai','Santacruz',19.0896,72.8495,true)
ON CONFLICT DO NOTHING;

-- Insert Caretaker Profile
INSERT INTO caretakers (id, skills, experience_years, hourly_rate, daily_rate, monthly_rate, kyc_status, is_available, rating, languages, bio) VALUES
  ('00000001-0000-0000-0000-000000000004','["elder_care","post_surgery","medication_management"]',5,200,1200,25000,'approved',true,4.8,'["Hindi","Marathi","English"]','Experienced caretaker with 5+ years in elderly care.')
ON CONFLICT DO NOTHING;

-- Insert Doctor Profile
INSERT INTO doctors (id, specialization, qualification, license_number, hospital_name, consultation_fee, approval_status, rating, bio) VALUES
  ('00000001-0000-0000-0000-000000000003','Geriatric Medicine','MD (Medicine), DM (Geriatrics)','MCI-12345-MH','Kokilaben Hospital',800,'approved',4.9,'Geriatrician with 15+ years experience in elderly care.')
ON CONFLICT DO NOTHING;

-- Insert Patient
INSERT INTO patients (id, user_id, name, age, gender, blood_group, medical_history, emergency_contact, emergency_phone, assigned_doctor_id, assigned_caretaker_id, address, lat, lng) VALUES
  ('p0000001-0000-0000-0000-000000000001','00000001-0000-0000-0000-000000000005','Ramesh Kumar',72,'Male','O+','["Diabetes Type 2","Hypertension","Arthritis"]','Priya Mehta','9876543211','00000001-0000-0000-0000-000000000003','00000001-0000-0000-0000-000000000004','45, Santacruz West, Mumbai',19.0896,72.8495)
ON CONFLICT DO NOTHING;
