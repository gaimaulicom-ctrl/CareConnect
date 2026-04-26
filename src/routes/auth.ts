/**
 * Authentication Routes
 * Login, Register, OTP Verification, Password Reset
 */

import { Hono } from 'hono'
import { users } from '../utils/db'
import { createToken, hashPassword, verifyPassword, generateOTP, generateId } from '../utils/jwt'

const auth = new Hono()

// POST /api/auth/login
auth.post('/login', async (c) => {
  const { email, password } = await c.req.json()

  if (!email || !password) {
    return c.json({ success: false, message: 'Email and password required' }, 400)
  }

  const user = users.find(u => u.email === email)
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

  return c.json({
    success: true,
    message: 'Login successful',
    data: {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        phone: user.phone,
        city: user.city,
        area: user.area,
        isVerified: user.isVerified,
        avatar: user.avatar
      }
    }
  })
})

// POST /api/auth/register
auth.post('/register', async (c) => {
  const body = await c.req.json()
  const { email, password, name, phone, role, city, area } = body

  if (!email || !password || !name || !phone || !role) {
    return c.json({ success: false, message: 'All required fields must be provided' }, 400)
  }

  const validRoles = ['family_member', 'patient', 'caretaker', 'doctor']
  if (!validRoles.includes(role)) {
    return c.json({ success: false, message: 'Invalid role. Must be one of: family_member, patient, caretaker, doctor' }, 400)
  }

  const existing = users.find(u => u.email === email)
  if (existing) {
    return c.json({ success: false, message: 'Email already registered' }, 409)
  }

  const newUser = {
    id: generateId('u'),
    email,
    password: hashPassword(password),
    name,
    phone,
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

  const token = await createToken({
    userId: newUser.id,
    email: newUser.email,
    role: newUser.role,
    name: newUser.name
  })

  return c.json({
    success: true,
    message: 'Registration successful. Please verify your email with OTP.',
    data: {
      token,
      user: {
        id: newUser.id,
        email: newUser.email,
        name: newUser.name,
        role: newUser.role,
        phone: newUser.phone,
        isVerified: newUser.isVerified
      },
      otp: newUser.otp // In production, send via SMS/email only
    }
  }, 201)
})

// POST /api/auth/verify-otp
auth.post('/verify-otp', async (c) => {
  const { email, otp } = await c.req.json()
  const user = users.find(u => u.email === email)

  if (!user) return c.json({ success: false, message: 'User not found' }, 404)
  if (user.otp !== otp) return c.json({ success: false, message: 'Invalid OTP' }, 400)
  if (user.otpExpiry && user.otpExpiry < Date.now()) {
    return c.json({ success: false, message: 'OTP expired. Request a new one.' }, 400)
  }

  user.isVerified = true
  user.otp = undefined
  user.otpExpiry = undefined

  return c.json({ success: true, message: 'Email verified successfully' })
})

// POST /api/auth/resend-otp
auth.post('/resend-otp', async (c) => {
  const { email } = await c.req.json()
  const user = users.find(u => u.email === email)

  if (!user) return c.json({ success: false, message: 'User not found' }, 404)

  user.otp = generateOTP()
  user.otpExpiry = Date.now() + 10 * 60 * 1000

  return c.json({
    success: true,
    message: 'OTP sent successfully',
    data: { otp: user.otp } // In production, send via SMS only
  })
})

// POST /api/auth/forgot-password
auth.post('/forgot-password', async (c) => {
  const { email } = await c.req.json()
  const user = users.find(u => u.email === email)

  if (!user) return c.json({ success: false, message: 'Email not found' }, 404)

  user.otp = generateOTP()
  user.otpExpiry = Date.now() + 10 * 60 * 1000

  return c.json({
    success: true,
    message: 'Password reset OTP sent',
    data: { otp: user.otp }
  })
})

// POST /api/auth/reset-password
auth.post('/reset-password', async (c) => {
  const { email, otp, newPassword } = await c.req.json()
  const user = users.find(u => u.email === email)

  if (!user) return c.json({ success: false, message: 'User not found' }, 404)
  if (user.otp !== otp) return c.json({ success: false, message: 'Invalid OTP' }, 400)
  if (user.otpExpiry && user.otpExpiry < Date.now()) {
    return c.json({ success: false, message: 'OTP expired' }, 400)
  }

  user.password = hashPassword(newPassword)
  user.otp = undefined
  user.otpExpiry = undefined

  return c.json({ success: true, message: 'Password reset successfully' })
})

// GET /api/auth/me (get current user from token)
auth.get('/me', async (c) => {
  const authHeader = c.req.header('Authorization')
  if (!authHeader) return c.json({ success: false, message: 'Unauthorized' }, 401)

  const token = authHeader.replace('Bearer ', '')
  try {
    const parts = token.split('.')
    const payload = JSON.parse(atob(parts[1]))
    const user = users.find(u => u.id === payload.userId)
    if (!user) return c.json({ success: false, message: 'User not found' }, 404)

    return c.json({
      success: true,
      data: {
        id: user.id, email: user.email, name: user.name,
        role: user.role, phone: user.phone, city: user.city,
        area: user.area, isVerified: user.isVerified, avatar: user.avatar
      }
    })
  } catch {
    return c.json({ success: false, message: 'Invalid token' }, 401)
  }
})

export default auth
