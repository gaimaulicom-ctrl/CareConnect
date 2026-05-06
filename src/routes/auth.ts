/**
 * Authentication Routes
 * Login, Register, OTP Verification, Password Reset, Admin Reset
 */

import { Hono } from 'hono'
import { users, caretakers } from '../utils/db'
import { createToken, hashPassword, verifyPassword, generateOTP, generateId } from '../utils/jwt'

const auth = new Hono()

// ─── POST /api/auth/login ───────────────────────────────────────────────────
auth.post('/login', async (c) => {
  const { email, password } = await c.req.json()
  if (!email || !password) {
    return c.json({ success: false, message: 'Email and password required' }, 400)
  }

  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase())
  if (!user) {
    return c.json({ success: false, message: 'Invalid credentials' }, 401)
  }
  if (!verifyPassword(password, user.password)) {
    return c.json({ success: false, message: 'Invalid credentials' }, 401)
  }
  if (!user.isActive) {
    return c.json({ success: false, message: 'Account deactivated. Contact support.' }, 403)
  }

  const token = await createToken({
    userId: user.id,
    email: user.email,
    role: user.role,
    name: user.name
  })

  // Extra caretaker info
  let extra: any = {}
  if (user.role === 'caretaker') {
    const ct = caretakers.find(c => c.id === user.id)
    if (ct) extra = { gender: ct.gender, totalEarnings: ct.totalEarnings, totalBookings: ct.totalBookings }
  }

  return c.json({
    success: true,
    message: 'Login successful',
    data: {
      token,
      user: {
        id: user.id, email: user.email, name: user.name,
        role: user.role, phone: user.phone, city: user.city,
        area: user.area, isVerified: user.isVerified, avatar: user.avatar,
        ...extra
      }
    }
  })
})

// ─── POST /api/auth/logout ──────────────────────────────────────────────────
auth.post('/logout', (c) => {
  // JWT is stateless – client discards token
  return c.json({ success: true, message: 'Logged out successfully' })
})

// ─── POST /api/auth/register ────────────────────────────────────────────────
auth.post('/register', async (c) => {
  const body = await c.req.json()
  const { email, password, name, phone, role, city, area, gender } = body

  if (!email || !password || !name || !phone || !role) {
    return c.json({ success: false, message: 'email, password, name, phone and role are required' }, 400)
  }

  const validRoles = ['family_member', 'patient', 'caretaker', 'doctor']
  if (!validRoles.includes(role)) {
    return c.json({ success: false, message: 'Invalid role. Use: family_member | patient | caretaker | doctor' }, 400)
  }

  const existing = users.find(u => u.email.toLowerCase() === email.toLowerCase())
  if (existing) {
    return c.json({ success: false, message: 'Email already registered' }, 409)
  }

  const newUser: any = {
    id: generateId('u'),
    email: email.toLowerCase(),
    password: hashPassword(password),
    name, phone,
    role: role as any,
    isVerified: false,
    isActive: true,
    city: city || 'Mumbai',
    area: area || '',
    createdAt: new Date().toISOString(),
    otp: generateOTP(),
    otpExpiry: Date.now() + 10 * 60 * 1000
  }
  users.push(newUser)

  // If registering as caretaker – also add to caretakers list
  if (role === 'caretaker') {
    const ctGender = gender === 'male' ? 'male' : 'female'
    caretakers.push({
      ...newUser,
      gender: ctGender,
      skills: [],
      experience: 0,
      hourlyRate: 200,
      dailyRate: 1200,
      weeklyRate: 7000,
      monthlyRate: 25000,
      isKYCVerified: false,
      kycStatus: 'pending',
      isAvailable: true,
      rating: 0,
      totalReviews: 0,
      languages: [],
      bio: '',
      certifications: [],
      totalEarnings: 0,
      totalBookings: 0
    })
  }

  const token = await createToken({
    userId: newUser.id, email: newUser.email,
    role: newUser.role, name: newUser.name
  })

  return c.json({
    success: true,
    message: 'Registration successful. Please verify your phone/email with OTP.',
    data: {
      token,
      user: {
        id: newUser.id, email: newUser.email, name: newUser.name,
        role: newUser.role, phone: newUser.phone, isVerified: newUser.isVerified
      },
      otp: newUser.otp  // Demo only – in production send via SMS/email
    }
  }, 201)
})

// ─── POST /api/auth/verify-otp ──────────────────────────────────────────────
auth.post('/verify-otp', async (c) => {
  const { email, otp } = await c.req.json()
  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase())
  if (!user) return c.json({ success: false, message: 'User not found' }, 404)
  if (user.otp !== otp) return c.json({ success: false, message: 'Invalid OTP' }, 400)
  if (user.otpExpiry && user.otpExpiry < Date.now()) {
    return c.json({ success: false, message: 'OTP expired. Request a new one.' }, 400)
  }
  user.isVerified = true
  user.otp = undefined
  user.otpExpiry = undefined
  return c.json({ success: true, message: 'Verified successfully' })
})

// ─── POST /api/auth/resend-otp ──────────────────────────────────────────────
auth.post('/resend-otp', async (c) => {
  const { email } = await c.req.json()
  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase())
  if (!user) return c.json({ success: false, message: 'User not found' }, 404)
  user.otp = generateOTP()
  user.otpExpiry = Date.now() + 10 * 60 * 1000
  return c.json({ success: true, message: 'OTP resent', data: { otp: user.otp } })
})

// ─── POST /api/auth/forgot-password ─────────────────────────────────────────
auth.post('/forgot-password', async (c) => {
  const { email } = await c.req.json()
  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase())
  if (!user) return c.json({ success: false, message: 'Email not found' }, 404)
  user.otp = generateOTP()
  user.otpExpiry = Date.now() + 10 * 60 * 1000
  return c.json({
    success: true,
    message: 'Password reset OTP sent to registered email/phone',
    data: { otp: user.otp }   // Demo only
  })
})

// ─── POST /api/auth/reset-password ──────────────────────────────────────────
auth.post('/reset-password', async (c) => {
  const { email, otp, newPassword } = await c.req.json()
  if (!email || !otp || !newPassword) {
    return c.json({ success: false, message: 'email, otp and newPassword required' }, 400)
  }
  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase())
  if (!user) return c.json({ success: false, message: 'User not found' }, 404)
  if (user.otp !== otp) return c.json({ success: false, message: 'Invalid OTP' }, 400)
  if (user.otpExpiry && user.otpExpiry < Date.now()) {
    return c.json({ success: false, message: 'OTP expired' }, 400)
  }
  if (newPassword.length < 6) {
    return c.json({ success: false, message: 'Password must be at least 6 characters' }, 400)
  }
  user.password = hashPassword(newPassword)
  user.otp = undefined
  user.otpExpiry = undefined
  return c.json({ success: true, message: 'Password reset successfully. Please login.' })
})

// ─── POST /api/auth/change-password ─────────────────────────────────────────
auth.post('/change-password', async (c) => {
  const { email, currentPassword, newPassword } = await c.req.json()
  if (!email || !currentPassword || !newPassword) {
    return c.json({ success: false, message: 'email, currentPassword and newPassword required' }, 400)
  }
  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase())
  if (!user) return c.json({ success: false, message: 'User not found' }, 404)
  if (!verifyPassword(currentPassword, user.password)) {
    return c.json({ success: false, message: 'Current password is incorrect' }, 401)
  }
  if (newPassword.length < 6) {
    return c.json({ success: false, message: 'New password must be at least 6 characters' }, 400)
  }
  user.password = hashPassword(newPassword)
  return c.json({ success: true, message: 'Password changed successfully' })
})

// ─── GET /api/auth/me ────────────────────────────────────────────────────────
auth.get('/me', async (c) => {
  const authHeader = c.req.header('Authorization')
  if (!authHeader) return c.json({ success: false, message: 'Unauthorized' }, 401)

  const token = authHeader.replace('Bearer ', '')
  try {
    const parts = token.split('.')
    const payload = JSON.parse(atob(parts[1]))
    const user = users.find(u => u.id === payload.userId)
    if (!user) return c.json({ success: false, message: 'User not found' }, 404)

    let extra: any = {}
    if (user.role === 'caretaker') {
      const ct = caretakers.find(c => c.id === user.id)
      if (ct) extra = {
        gender: ct.gender, skills: ct.skills, experience: ct.experience,
        dailyRate: ct.dailyRate, weeklyRate: ct.weeklyRate, monthlyRate: ct.monthlyRate,
        totalEarnings: ct.totalEarnings, totalBookings: ct.totalBookings,
        kycStatus: ct.kycStatus, isAvailable: ct.isAvailable, rating: ct.rating
      }
    }

    return c.json({
      success: true,
      data: {
        id: user.id, email: user.email, name: user.name,
        role: user.role, phone: user.phone, city: user.city,
        area: user.area, isVerified: user.isVerified, avatar: user.avatar,
        ...extra
      }
    })
  } catch {
    return c.json({ success: false, message: 'Invalid or expired token' }, 401)
  }
})

export default auth
