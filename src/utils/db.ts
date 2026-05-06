/**
 * In-Memory Database Simulation
 * Production: Replace with Cloudflare D1 or external PostgreSQL/MongoDB
 */

import type { UserRole } from '../middleware/auth'

// ─── Commission Config ──────────────────────────────────────────────────────
export const COMMISSION_RATE = 0.10 // 10% platform commission

// ─── Package Pricing ────────────────────────────────────────────────────────
export interface PackagePlan {
  id: string
  name: string
  type: 'basic' | 'premium' | 'emergency'
  price: number
  duration: string // e.g. "1 month", "3 months"
  features: string[]
  isActive: boolean
  updatedAt: string
}

export const packagePlans: PackagePlan[] = [
  {
    id: 'plan_basic',
    name: 'Basic Care',
    type: 'basic',
    price: 1999,
    duration: '1 month',
    features: [
      'Up to 5 caretaker bookings/month',
      'Health log monitoring',
      'Medicine reminders',
      'Email support',
      '1 doctor consultation'
    ],
    isActive: true,
    updatedAt: '2024-01-01T00:00:00Z'
  },
  {
    id: 'plan_premium',
    name: 'Premium Care',
    type: 'premium',
    price: 4999,
    duration: '3 months',
    features: [
      'Unlimited caretaker bookings',
      'Priority smart matching',
      'Advanced health analytics',
      'GPS live tracking',
      'Video consultations (5/month)',
      '24/7 emergency support',
      'Dedicated relationship manager',
      'Unlimited doctor consultations'
    ],
    isActive: true,
    updatedAt: '2024-01-01T00:00:00Z'
  },
  {
    id: 'plan_emergency',
    name: 'Emergency Response',
    type: 'emergency',
    price: 999,
    duration: '1 month',
    features: [
      'SOS alert system',
      'Emergency contacts (up to 5)',
      'Nearest caretaker dispatch',
      'Ambulance coordination',
      'Fall detection alerts',
      '24/7 helpline'
    ],
    isActive: true,
    updatedAt: '2024-01-01T00:00:00Z'
  }
]

// ─── Interfaces ─────────────────────────────────────────────────────────────

export interface User {
  id: string
  email: string
  password: string
  name: string
  phone: string
  role: UserRole
  avatar?: string
  isVerified: boolean
  isActive: boolean
  city: string
  area: string
  lat?: number
  lng?: number
  createdAt: string
  otp?: string
  otpExpiry?: number
}

export interface Caretaker extends User {
  gender: 'female' | 'male'          // lady / gentleman category
  skills: string[]
  experience: number
  dailyRate: number
  hourlyRate: number
  weeklyRate: number                  // new: weekly rate
  monthlyRate: number
  isKYCVerified: boolean
  kycStatus: 'pending' | 'approved' | 'rejected'
  isAvailable: boolean
  rating: number
  totalReviews: number
  languages: string[]
  bio: string
  certifications: string[]
  totalEarnings: number               // cumulative caretaker earnings (after commission)
  totalBookings: number
}

export interface Doctor extends User {
  specialization: string
  qualification: string
  licenseNumber: string
  hospitalName: string
  consultationFee: number
  isApproved: boolean
  approvalStatus: 'pending' | 'approved' | 'rejected'
  rating: number
  totalReviews: number
  availableSlots: string[]
  bio: string
}

export interface Patient {
  id: string
  userId: string
  name: string
  age: number
  gender: string
  bloodGroup: string
  medicalHistory: string[]
  emergencyContact: string
  emergencyPhone: string
  assignedDoctorId?: string
  assignedCaretakerId?: string
  address: string
  lat?: number
  lng?: number
  createdAt: string
}

export interface Booking {
  id: string
  patientId: string
  caretakerId: string
  familyMemberId: string
  // Booking categories:
  // short_term_daily = daily (1 day or multiple days as daily rate)
  // long_term_weekly  = 1 week package
  // long_term_monthly = 1 month package
  // hourly = per hour
  bookingCategory: 'short_term_daily' | 'long_term_weekly' | 'long_term_monthly' | 'hourly'
  type: 'hourly' | 'daily' | 'weekly' | 'monthly'   // keeps backward compat
  status: 'pending' | 'accepted' | 'ongoing' | 'completed' | 'cancelled'
  startDate: string
  endDate: string
  startTime?: string
  endTime?: string
  totalAmount: number         // gross amount billed to family
  commissionAmount: number    // platform 10% cut
  caretakerEarnings: number   // net to caretaker (90%)
  isPaid: boolean
  notes: string
  createdAt: string
  updatedAt: string
  address: string
  paymentId?: string
}

export interface HealthLog {
  id: string
  patientId: string
  caretakerId?: string
  doctorId?: string
  bp: string
  sugar: number
  pulse: number
  temperature?: number
  weight?: number
  oxygenSaturation?: number
  notes: string
  date: string
  createdAt: string
}

export interface EmergencyLog {
  id: string
  patientId: string
  triggeredBy: string
  type: 'sos' | 'fall' | 'abnormal_vitals'
  status: 'active' | 'acknowledged' | 'resolved'
  notifiedContacts: string[]
  location?: { lat: number; lng: number }
  notes: string
  createdAt: string
  resolvedAt?: string
}

export interface Medicine {
  id: string
  patientId: string
  name: string
  dosage: string
  frequency: string
  times: string[]
  startDate: string
  endDate: string
  prescribedBy: string
  isActive: boolean
  createdAt: string
}

export interface MedicineLog {
  id: string
  medicineId: string
  patientId: string
  scheduledTime: string
  takenAt?: string
  status: 'pending' | 'taken' | 'missed'
  date: string
}

export interface Payment {
  id: string
  bookingId?: string
  userId: string
  amount: number                      // total charged
  commissionAmount: number            // platform 10% cut
  caretakerEarnings: number           // net to caretaker 90%
  currency: string
  method: 'upi' | 'card' | 'wallet' | 'netbanking'
  status: 'pending' | 'completed' | 'failed' | 'refunded'
  razorpayOrderId?: string
  razorpayPaymentId?: string
  plan?: 'basic' | 'premium' | 'emergency'
  description: string
  createdAt: string
}

export interface Review {
  id: string
  reviewerId: string
  reviewerName: string
  targetId: string
  targetType: 'caretaker' | 'doctor'
  rating: number
  comment: string
  isModerated: boolean
  createdAt: string
}

export interface Notification {
  id: string
  userId: string
  title: string
  message: string
  type: 'booking' | 'payment' | 'emergency' | 'health' | 'medicine' | 'system'
  isRead: boolean
  createdAt: string
}

// ─── Utility ─────────────────────────────────────────────────────────────────
export function calcCommission(amount: number) {
  const commissionAmount = Math.round(amount * COMMISSION_RATE)
  const caretakerEarnings = amount - commissionAmount
  return { commissionAmount, caretakerEarnings }
}

// ─── Seed Data ───────────────────────────────────────────────────────────────

export const users: User[] = [
  {
    id: 'u001',
    email: 'admin@careconnect.in',
    password: 'hashed_admin123',
    name: 'Rajesh Sharma',
    phone: '9876543210',
    role: 'super_admin',
    isVerified: true,
    isActive: true,
    city: 'Mumbai',
    area: 'Andheri West',
    lat: 19.1196,
    lng: 72.8465,
    createdAt: '2024-01-01T00:00:00Z'
  },
  {
    id: 'u002',
    email: 'family@careconnect.in',
    password: 'hashed_family123',
    name: 'Priya Mehta',
    phone: '9876543211',
    role: 'family_member',
    isVerified: true,
    isActive: true,
    city: 'Mumbai',
    area: 'Bandra West',
    lat: 19.0596,
    lng: 72.8295,
    createdAt: '2024-01-15T00:00:00Z'
  },
  {
    id: 'u003',
    email: 'doctor@careconnect.in',
    password: 'hashed_doctor123',
    name: 'Dr. Suresh Patel',
    phone: '9876543212',
    role: 'doctor',
    isVerified: true,
    isActive: true,
    city: 'Mumbai',
    area: 'Thane West',
    lat: 19.2183,
    lng: 72.9781,
    createdAt: '2024-01-10T00:00:00Z'
  },
  {
    id: 'u004',
    email: 'caretaker@careconnect.in',
    password: 'hashed_care123',
    name: 'Sunita Devi',
    phone: '9876543213',
    role: 'caretaker',
    isVerified: true,
    isActive: true,
    city: 'Mumbai',
    area: 'Kurla',
    lat: 19.0726,
    lng: 72.8888,
    createdAt: '2024-01-20T00:00:00Z'
  },
  {
    id: 'u005',
    email: 'patient@careconnect.in',
    password: 'hashed_patient123',
    name: 'Ramesh Kumar',
    phone: '9876543214',
    role: 'patient',
    isVerified: true,
    isActive: true,
    city: 'Mumbai',
    area: 'Santacruz',
    lat: 19.0896,
    lng: 72.8495,
    createdAt: '2024-01-25T00:00:00Z'
  }
]

export const caretakers: Caretaker[] = [
  {
    id: 'u004',
    email: 'caretaker@careconnect.in',
    password: 'hashed_care123',
    name: 'Sunita Devi',
    phone: '9876543213',
    role: 'caretaker',
    gender: 'female',
    isVerified: true,
    isActive: true,
    city: 'Mumbai',
    area: 'Kurla',
    lat: 19.0726,
    lng: 72.8888,
    createdAt: '2024-01-20T00:00:00Z',
    skills: ['elder_care', 'post_surgery', 'medication_management'],
    experience: 5,
    hourlyRate: 200,
    dailyRate: 1200,
    weeklyRate: 7000,
    monthlyRate: 25000,
    isKYCVerified: true,
    kycStatus: 'approved',
    isAvailable: true,
    rating: 4.8,
    totalReviews: 34,
    languages: ['Hindi', 'Marathi', 'English'],
    bio: 'Experienced caretaker with 5+ years in elderly care and post-surgery recovery.',
    certifications: ['First Aid', 'Elder Care Certificate', 'CPR Certified'],
    totalEarnings: 135000,
    totalBookings: 42
  },
  {
    id: 'ct002',
    email: 'care2@careconnect.in',
    password: 'hashed_care123',
    name: 'Meena Kumari',
    phone: '9876543215',
    role: 'caretaker',
    gender: 'female',
    isVerified: true,
    isActive: true,
    city: 'Mumbai',
    area: 'Andheri East',
    lat: 19.1136,
    lng: 72.8697,
    createdAt: '2024-02-01T00:00:00Z',
    skills: ['dementia_care', 'elder_care', 'physiotherapy_assist'],
    experience: 8,
    hourlyRate: 250,
    dailyRate: 1500,
    weeklyRate: 9000,
    monthlyRate: 30000,
    isKYCVerified: true,
    kycStatus: 'approved',
    isAvailable: true,
    rating: 4.9,
    totalReviews: 56,
    languages: ['Hindi', 'Marathi', 'Tamil'],
    bio: 'Specialized in dementia care with 8 years experience. Certified caregiver.',
    certifications: ['Dementia Care Specialist', 'First Aid', 'CPR', 'Palliative Care'],
    totalEarnings: 210000,
    totalBookings: 68
  },
  {
    id: 'ct003',
    email: 'care3@careconnect.in',
    password: 'hashed_care123',
    name: 'Rajan Singh',
    phone: '9876543216',
    role: 'caretaker',
    gender: 'male',
    isVerified: true,
    isActive: true,
    city: 'Thane',
    area: 'Thane West',
    lat: 19.2183,
    lng: 72.9681,
    createdAt: '2024-02-10T00:00:00Z',
    skills: ['bedridden_care', 'wound_care', 'elder_care'],
    experience: 3,
    hourlyRate: 180,
    dailyRate: 1000,
    weeklyRate: 6000,
    monthlyRate: 20000,
    isKYCVerified: false,
    kycStatus: 'pending',
    isAvailable: true,
    rating: 4.3,
    totalReviews: 12,
    languages: ['Hindi', 'Punjabi'],
    bio: 'Dedicated caretaker specializing in bedridden patients and wound care management.',
    certifications: ['First Aid', 'Wound Care Certificate'],
    totalEarnings: 54000,
    totalBookings: 18
  },
  {
    id: 'ct004',
    email: 'care4@careconnect.in',
    password: 'hashed_care123',
    name: 'Lakshmi Bai',
    phone: '9876543217',
    role: 'caretaker',
    gender: 'female',
    isVerified: true,
    isActive: true,
    city: 'Navi Mumbai',
    area: 'Vashi',
    lat: 19.0771,
    lng: 72.9988,
    createdAt: '2024-03-01T00:00:00Z',
    skills: ['elder_care', 'diabetes_care', 'medication_management', 'post_surgery'],
    experience: 10,
    hourlyRate: 300,
    dailyRate: 1800,
    weeklyRate: 11000,
    monthlyRate: 35000,
    isKYCVerified: true,
    kycStatus: 'approved',
    isAvailable: false,
    rating: 5.0,
    totalReviews: 78,
    languages: ['Hindi', 'Telugu', 'Marathi', 'English'],
    bio: 'Senior caregiver with 10 years of experience. Expert in diabetes management and post-surgery care.',
    certifications: ['Advanced Caregiver', 'Diabetes Management', 'First Aid', 'CPR', 'Palliative Care'],
    totalEarnings: 378000,
    totalBookings: 95
  },
  {
    id: 'ct005',
    email: 'care5@careconnect.in',
    password: 'hashed_care123',
    name: 'Arun Sharma',
    phone: '9876543220',
    role: 'caretaker',
    gender: 'male',
    isVerified: true,
    isActive: true,
    city: 'Mumbai',
    area: 'Borivali West',
    lat: 19.2307,
    lng: 72.8567,
    createdAt: '2024-03-15T00:00:00Z',
    skills: ['elder_care', 'physiotherapy_assist', 'mobility_support'],
    experience: 4,
    hourlyRate: 190,
    dailyRate: 1100,
    weeklyRate: 6500,
    monthlyRate: 22000,
    isKYCVerified: true,
    kycStatus: 'approved',
    isAvailable: true,
    rating: 4.6,
    totalReviews: 22,
    languages: ['Hindi', 'Gujarati', 'English'],
    bio: 'Male caretaker specializing in physiotherapy assistance and mobility support for elderly men.',
    certifications: ['Physiotherapy Assistant', 'First Aid', 'CPR'],
    totalEarnings: 72000,
    totalBookings: 28
  }
]

export const doctors: Doctor[] = [
  {
    id: 'u003',
    email: 'doctor@careconnect.in',
    password: 'hashed_doctor123',
    name: 'Dr. Suresh Patel',
    phone: '9876543212',
    role: 'doctor',
    isVerified: true,
    isActive: true,
    city: 'Mumbai',
    area: 'Thane West',
    lat: 19.2183,
    lng: 72.9781,
    createdAt: '2024-01-10T00:00:00Z',
    specialization: 'Geriatric Medicine',
    qualification: 'MD (Medicine), DM (Geriatrics)',
    licenseNumber: 'MCI-12345-MH',
    hospitalName: 'Kokilaben Dhirubhai Ambani Hospital',
    consultationFee: 800,
    isApproved: true,
    approvalStatus: 'approved',
    rating: 4.9,
    totalReviews: 145,
    availableSlots: ['Mon 10-1', 'Wed 10-1', 'Fri 10-1'],
    bio: 'Geriatrician with 15+ years experience in elderly care, chronic disease management, and palliative care.'
  },
  {
    id: 'doc002',
    email: 'doc2@careconnect.in',
    password: 'hashed_doctor123',
    name: 'Dr. Anjali Verma',
    phone: '9876543218',
    role: 'doctor',
    isVerified: true,
    isActive: true,
    city: 'Mumbai',
    area: 'Dadar',
    lat: 19.0186,
    lng: 72.8400,
    createdAt: '2024-01-20T00:00:00Z',
    specialization: 'Neurology',
    qualification: 'MD (Neurology), Fellowship in Dementia Care',
    licenseNumber: 'MCI-67890-MH',
    hospitalName: 'Hinduja Hospital',
    consultationFee: 1200,
    isApproved: true,
    approvalStatus: 'approved',
    rating: 4.7,
    totalReviews: 89,
    availableSlots: ['Tue 9-12', 'Thu 9-12', 'Sat 9-11'],
    bio: 'Neurologist specializing in dementia, Alzheimer\'s, and Parkinson\'s disease management.'
  },
  {
    id: 'doc003',
    email: 'doc3@careconnect.in',
    password: 'hashed_doctor123',
    name: 'Dr. Arjun Khanna',
    phone: '9876543219',
    role: 'doctor',
    isVerified: false,
    isActive: true,
    city: 'Thane',
    area: 'Thane East',
    lat: 19.2290,
    lng: 72.9970,
    createdAt: '2024-03-05T00:00:00Z',
    specialization: 'Cardiology',
    qualification: 'MD (Cardiology), DM (Cardiac Sciences)',
    licenseNumber: 'MCI-11223-MH',
    hospitalName: 'Jupiter Hospital Thane',
    consultationFee: 1500,
    isApproved: false,
    approvalStatus: 'pending',
    rating: 0,
    totalReviews: 0,
    availableSlots: ['Mon 2-5', 'Wed 2-5'],
    bio: 'Interventional cardiologist with expertise in cardiac care for elderly patients.'
  }
]

export const patients: Patient[] = [
  {
    id: 'p001',
    userId: 'u005',
    name: 'Ramesh Kumar',
    age: 72,
    gender: 'Male',
    bloodGroup: 'O+',
    medicalHistory: ['Diabetes Type 2', 'Hypertension', 'Arthritis'],
    emergencyContact: 'Priya Mehta',
    emergencyPhone: '9876543211',
    assignedDoctorId: 'u003',
    assignedCaretakerId: 'u004',
    address: '45, Santacruz West, Mumbai - 400054',
    lat: 19.0896,
    lng: 72.8495,
    createdAt: '2024-01-25T00:00:00Z'
  },
  {
    id: 'p002',
    userId: 'u002',
    name: 'Kamla Devi Mehta',
    age: 68,
    gender: 'Female',
    bloodGroup: 'A+',
    medicalHistory: ['Osteoporosis', 'Thyroid'],
    emergencyContact: 'Priya Mehta',
    emergencyPhone: '9876543211',
    assignedDoctorId: 'doc002',
    address: '12, Bandra West, Mumbai - 400050',
    lat: 19.0596,
    lng: 72.8295,
    createdAt: '2024-02-05T00:00:00Z'
  }
]

// Seed bookings with commission fields
const b1gross = 25000
const b1comm = calcCommission(b1gross)
const b2gross = 1500
const b2comm = calcCommission(b2gross)
const b3gross = 1200
const b3comm = calcCommission(b3gross)

export const bookings: Booking[] = [
  {
    id: 'b001',
    patientId: 'p001',
    caretakerId: 'u004',
    familyMemberId: 'u002',
    bookingCategory: 'long_term_monthly',
    type: 'monthly',
    status: 'ongoing',
    startDate: '2024-04-01',
    endDate: '2024-04-30',
    totalAmount: b1gross,
    commissionAmount: b1comm.commissionAmount,
    caretakerEarnings: b1comm.caretakerEarnings,
    isPaid: true,
    notes: 'Patient needs morning and evening medication assistance',
    createdAt: '2024-03-28T10:00:00Z',
    updatedAt: '2024-04-01T08:00:00Z',
    address: '45, Santacruz West, Mumbai',
    paymentId: 'pay_001'
  },
  {
    id: 'b002',
    patientId: 'p002',
    caretakerId: 'ct002',
    familyMemberId: 'u002',
    bookingCategory: 'short_term_daily',
    type: 'daily',
    status: 'pending',
    startDate: '2024-04-26',
    endDate: '2024-04-26',
    startTime: '08:00',
    endTime: '20:00',
    totalAmount: b2gross,
    commissionAmount: b2comm.commissionAmount,
    caretakerEarnings: b2comm.caretakerEarnings,
    isPaid: false,
    notes: 'Help with bathing and physiotherapy exercises',
    createdAt: '2024-04-25T18:00:00Z',
    updatedAt: '2024-04-25T18:00:00Z',
    address: '12, Bandra West, Mumbai'
  },
  {
    id: 'b003',
    patientId: 'p001',
    caretakerId: 'ct004',
    familyMemberId: 'u002',
    bookingCategory: 'hourly',
    type: 'hourly',
    status: 'completed',
    startDate: '2024-04-20',
    endDate: '2024-04-20',
    startTime: '10:00',
    endTime: '14:00',
    totalAmount: b3gross,
    commissionAmount: b3comm.commissionAmount,
    caretakerEarnings: b3comm.caretakerEarnings,
    isPaid: true,
    notes: 'Post-surgery follow-up care',
    createdAt: '2024-04-19T12:00:00Z',
    updatedAt: '2024-04-20T14:30:00Z',
    address: '45, Santacruz West, Mumbai',
    paymentId: 'pay_002'
  },
  {
    id: 'b004',
    patientId: 'p001',
    caretakerId: 'ct003',
    familyMemberId: 'u002',
    bookingCategory: 'long_term_weekly',
    type: 'weekly',
    status: 'accepted',
    startDate: '2024-04-29',
    endDate: '2024-05-05',
    totalAmount: 6000,
    commissionAmount: calcCommission(6000).commissionAmount,
    caretakerEarnings: calcCommission(6000).caretakerEarnings,
    isPaid: false,
    notes: 'Weekly wound care and bedridden support',
    createdAt: '2024-04-27T10:00:00Z',
    updatedAt: '2024-04-27T12:00:00Z',
    address: '45, Santacruz West, Mumbai'
  }
]

export const healthLogs = [
  { id: 'h001', patientId: 'p001', caretakerId: 'u004', bp: '130/80', sugar: 145, pulse: 78, temperature: 98.6, weight: 72, oxygenSaturation: 97, notes: 'Patient in good condition. Had breakfast on time.', date: '2024-04-26', createdAt: '2024-04-26T08:30:00Z' },
  { id: 'h002', patientId: 'p001', caretakerId: 'u004', bp: '135/85', sugar: 160, pulse: 82, temperature: 99.1, weight: 72, oxygenSaturation: 96, notes: 'Slight elevation in sugar. Reminded about diet.', date: '2024-04-25', createdAt: '2024-04-25T08:30:00Z' },
  { id: 'h003', patientId: 'p001', caretakerId: 'u004', bp: '128/78', sugar: 138, pulse: 76, temperature: 98.4, weight: 71.5, oxygenSaturation: 98, notes: 'Good day. Morning walk done.', date: '2024-04-24', createdAt: '2024-04-24T08:30:00Z' },
  { id: 'h004', patientId: 'p001', caretakerId: 'u004', bp: '142/90', sugar: 175, pulse: 88, temperature: 99.8, oxygenSaturation: 95, notes: 'BP slightly high. Doctor notified.', date: '2024-04-23', createdAt: '2024-04-23T08:30:00Z' },
  { id: 'h005', patientId: 'p001', caretakerId: 'u004', bp: '125/75', sugar: 130, pulse: 74, temperature: 98.2, weight: 71, oxygenSaturation: 98, notes: 'Excellent vitals today.', date: '2024-04-22', createdAt: '2024-04-22T08:30:00Z' },
  { id: 'h006', patientId: 'p001', caretakerId: 'u004', bp: '138/88', sugar: 155, pulse: 80, temperature: 98.8, weight: 71.5, oxygenSaturation: 97, notes: 'Regular check. All within range.', date: '2024-04-21', createdAt: '2024-04-21T08:30:00Z' },
  { id: 'h007', patientId: 'p001', caretakerId: 'u004', bp: '132/82', sugar: 142, pulse: 77, temperature: 98.5, weight: 72, oxygenSaturation: 97, notes: 'Morning vitals recorded.', date: '2024-04-20', createdAt: '2024-04-20T08:30:00Z' },
  { id: 'h008', patientId: 'p002', caretakerId: 'ct002', bp: '120/70', sugar: 105, pulse: 72, temperature: 98.0, oxygenSaturation: 99, notes: 'Good health status today.', date: '2024-04-26', createdAt: '2024-04-26T09:00:00Z' }
]

export const emergencyLogs = [
  {
    id: 'e001', patientId: 'p001', triggeredBy: 'u002', type: 'sos',
    status: 'resolved', notifiedContacts: ['u002', 'u003', 'u004'],
    location: { lat: 19.0896, lng: 72.8495 },
    notes: 'Patient experienced chest pain. Ambulance called.',
    createdAt: '2024-04-15T14:30:00Z', resolvedAt: '2024-04-15T15:45:00Z'
  },
  {
    id: 'e002', patientId: 'p002', triggeredBy: 'ct002', type: 'abnormal_vitals',
    status: 'acknowledged', notifiedContacts: ['u002', 'doc002'],
    notes: 'BP extremely high - 180/110. Doctor consulted.',
    createdAt: '2024-04-20T11:00:00Z'
  }
]

export const medicines = [
  { id: 'm001', patientId: 'p001', name: 'Metformin 500mg', dosage: '1 tablet', frequency: 'twice_daily', times: ['08:00', '20:00'], startDate: '2024-01-01', endDate: '2024-12-31', prescribedBy: 'u003', isActive: true, createdAt: '2024-01-01T00:00:00Z' },
  { id: 'm002', patientId: 'p001', name: 'Amlodipine 5mg', dosage: '1 tablet', frequency: 'once_daily', times: ['09:00'], startDate: '2024-01-01', endDate: '2024-12-31', prescribedBy: 'u003', isActive: true, createdAt: '2024-01-01T00:00:00Z' },
  { id: 'm003', patientId: 'p001', name: 'Aspirin 75mg', dosage: '1 tablet', frequency: 'once_daily', times: ['07:00'], startDate: '2024-01-01', endDate: '2024-12-31', prescribedBy: 'u003', isActive: true, createdAt: '2024-01-01T00:00:00Z' },
  { id: 'm004', patientId: 'p002', name: 'Levothyroxine 50mcg', dosage: '1 tablet', frequency: 'once_daily', times: ['07:00'], startDate: '2024-02-01', endDate: '2024-12-31', prescribedBy: 'doc002', isActive: true, createdAt: '2024-02-01T00:00:00Z' }
]

export const payments: Payment[] = [
  {
    id: 'pay_001', bookingId: 'b001', userId: 'u002',
    amount: 25000, commissionAmount: 2500, caretakerEarnings: 22500,
    currency: 'INR', method: 'upi', status: 'completed',
    razorpayOrderId: 'order_abc123', razorpayPaymentId: 'pay_xyz789',
    description: 'Monthly caretaker booking - April 2024',
    createdAt: '2024-03-28T10:30:00Z'
  },
  {
    id: 'pay_002', bookingId: 'b003', userId: 'u002',
    amount: 1200, commissionAmount: 120, caretakerEarnings: 1080,
    currency: 'INR', method: 'card', status: 'completed',
    description: 'Hourly caretaker booking - April 20',
    createdAt: '2024-04-20T09:30:00Z'
  },
  {
    id: 'pay_003', userId: 'u002',
    amount: 4999, commissionAmount: 0, caretakerEarnings: 0,
    currency: 'INR', method: 'upi', status: 'completed',
    plan: 'premium', description: 'Premium Plan Subscription - 3 months',
    createdAt: '2024-04-01T00:00:00Z'
  }
]

export const reviews = [
  { id: 'r001', reviewerId: 'u002', reviewerName: 'Priya Mehta', targetId: 'u004', targetType: 'caretaker', rating: 5, comment: 'Sunita is absolutely wonderful! Very professional and caring. My father adores her.', isModerated: true, createdAt: '2024-04-15T00:00:00Z' },
  { id: 'r002', reviewerId: 'u002', reviewerName: 'Priya Mehta', targetId: 'u003', targetType: 'doctor', rating: 5, comment: 'Dr. Patel is extremely knowledgeable and always available. Highly recommended for elderly care.', isModerated: true, createdAt: '2024-04-10T00:00:00Z' },
  { id: 'r003', reviewerId: 'u005', reviewerName: 'Ramesh Kumar', targetId: 'ct002', targetType: 'caretaker', rating: 5, comment: 'Meena is very patient and kind. She understands my needs perfectly.', isModerated: true, createdAt: '2024-04-12T00:00:00Z' }
]

export const notifications = [
  { id: 'n001', userId: 'u002', title: 'Booking Confirmed', message: 'Sunita Devi has accepted your booking for April 2024', type: 'booking', isRead: false, createdAt: '2024-04-01T08:00:00Z' },
  { id: 'n002', userId: 'u002', title: 'Health Alert', message: "Ramesh Kumar's BP reading is slightly high today: 142/90", type: 'health', isRead: false, createdAt: '2024-04-23T08:45:00Z' },
  { id: 'n003', userId: 'u002', title: 'Payment Successful', message: 'Payment of ₹25,000 for April booking confirmed', type: 'payment', isRead: false, createdAt: '2024-03-28T10:30:00Z' },
  { id: 'n004', userId: 'u003', title: 'New Patient Assigned', message: 'Ramesh Kumar has been assigned to your care', type: 'system', isRead: true, createdAt: '2024-01-25T00:00:00Z' },
  { id: 'n005', userId: 'u004', title: 'Medicine Reminder', message: 'Ramesh Kumar - Metformin 500mg due at 08:00 AM', type: 'medicine', isRead: true, createdAt: '2024-04-26T07:45:00Z' }
]
