import { Hono } from 'hono'
import { users, caretakers, doctors, bookings, payments, reviews, emergencyLogs, patients, packagePlans, COMMISSION_RATE, calcCommission } from '../utils/db'
import { hashPassword, generateId } from '../utils/jwt'

const adminRoutes = new Hono()

// ─── Admin Dashboard Stats ──────────────────────────────────────────────────
adminRoutes.get('/dashboard', (c) => {
  const totalRevenue = payments.filter(p => p.status === 'completed').reduce((s, p) => s + p.amount, 0)
  const totalCommission = payments.filter(p => p.status === 'completed').reduce((s, p) => s + p.commissionAmount, 0)
  const totalCaretakerEarnings = payments.filter(p => p.status === 'completed').reduce((s, p) => s + p.caretakerEarnings, 0)
  const thisMonthRevenue = payments.filter(p => p.status === 'completed' && p.createdAt.startsWith(new Date().toISOString().substring(0,7))).reduce((s, p) => s + p.amount, 0)

  return c.json({
    success: true,
    data: {
      users: {
        total: users.length,
        doctors: users.filter(u => u.role === 'doctor').length,
        caretakers: users.filter(u => u.role === 'caretaker').length,
        families: users.filter(u => u.role === 'family_member').length,
        patients: patients.length,
        newThisMonth: users.filter(u => u.createdAt.startsWith(new Date().toISOString().substring(0,7))).length
      },
      bookings: {
        total: bookings.length,
        pending: bookings.filter(b => b.status === 'pending').length,
        accepted: bookings.filter(b => b.status === 'accepted').length,
        ongoing: bookings.filter(b => b.status === 'ongoing').length,
        completed: bookings.filter(b => b.status === 'completed').length,
        cancelled: bookings.filter(b => b.status === 'cancelled').length,
        byCategory: {
          hourly: bookings.filter(b => b.bookingCategory === 'hourly').length,
          short_term_daily: bookings.filter(b => b.bookingCategory === 'short_term_daily').length,
          long_term_weekly: bookings.filter(b => b.bookingCategory === 'long_term_weekly').length,
          long_term_monthly: bookings.filter(b => b.bookingCategory === 'long_term_monthly').length
        }
      },
      revenue: {
        total: totalRevenue,
        thisMonth: thisMonthRevenue,
        platformCommission: totalCommission,
        caretakerEarnings: totalCaretakerEarnings,
        commissionRate: COMMISSION_RATE,
        commissionPercent: '10%',
        transactions: payments.filter(p => p.status === 'completed').length
      },
      verifications: {
        pendingKYC: caretakers.filter(ct => ct.kycStatus === 'pending').length,
        pendingDoctors: doctors.filter(d => d.approvalStatus === 'pending').length,
        pendingReviews: reviews.filter(r => !r.isModerated).length
      },
      emergencies: {
        total: emergencyLogs.length,
        active: emergencyLogs.filter(e => e.status === 'active').length,
        resolved: emergencyLogs.filter(e => e.status === 'resolved').length
      },
      recentActivity: [
        { type: 'booking', message: 'New weekly booking from Priya Mehta', time: '2 hours ago' },
        { type: 'kyc', message: 'KYC submission by Rajan Singh', time: '5 hours ago' },
        { type: 'emergency', message: 'SOS alert resolved for Ramesh Kumar', time: '1 day ago' },
        { type: 'payment', message: '₹25,000 payment received (₹2,500 commission)', time: '2 days ago' },
        { type: 'review', message: 'New 5-star review for Sunita Devi', time: '3 days ago' }
      ]
    }
  })
})

// ─── User Management ────────────────────────────────────────────────────────
adminRoutes.get('/users', (c) => {
  const role = c.req.query('role')
  const search = c.req.query('search')
  let list = [...users]
  if (role) list = list.filter(u => u.role === role)
  if (search) list = list.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  )
  return c.json({
    success: true,
    data: list.map(u => ({ ...u, password: undefined }))
  })
})

adminRoutes.put('/users/:id/toggle', (c) => {
  const user = users.find(u => u.id === c.req.param('id'))
  if (!user) return c.json({ success: false, message: 'User not found' }, 404)
  user.isActive = !user.isActive
  return c.json({ success: true, message: `User ${user.isActive ? 'activated' : 'deactivated'}`, data: { id: user.id, isActive: user.isActive } })
})

// ─── Admin Reset Password ───────────────────────────────────────────────────
adminRoutes.post('/users/:id/reset-password', async (c) => {
  const { newPassword } = await c.req.json()
  if (!newPassword || newPassword.length < 6) {
    return c.json({ success: false, message: 'Password must be at least 6 characters' }, 400)
  }
  const user = users.find(u => u.id === c.req.param('id'))
  if (!user) return c.json({ success: false, message: 'User not found' }, 404)
  user.password = hashPassword(newPassword)
  return c.json({ success: true, message: `Password reset for ${user.name} (${user.email})` })
})

// ─── KYC Management ─────────────────────────────────────────────────────────
adminRoutes.get('/kyc', (c) => {
  const status = c.req.query('status') || 'all'
  const list = (status === 'all' ? caretakers : caretakers.filter(ct => ct.kycStatus === status))
    .map(ct => ({
      id: ct.id, name: ct.name, email: ct.email, phone: ct.phone,
      gender: ct.gender, area: ct.area, city: ct.city,
      kycStatus: ct.kycStatus, skills: ct.skills,
      experience: ct.experience, createdAt: ct.createdAt,
      totalEarnings: ct.totalEarnings, totalBookings: ct.totalBookings
    }))
  return c.json({ success: true, data: list })
})

adminRoutes.put('/kyc/:id', async (c) => {
  const { status, notes } = await c.req.json()
  const ct = caretakers.find(x => x.id === c.req.param('id'))
  if (!ct) return c.json({ success: false, message: 'Caretaker not found' }, 404)
  ct.kycStatus = status
  ct.isKYCVerified = status === 'approved'
  return c.json({ success: true, message: `KYC ${status}`, data: { id: ct.id, kycStatus: ct.kycStatus } })
})

// ─── Doctor Approval ────────────────────────────────────────────────────────
adminRoutes.get('/doctor-approvals', (c) => {
  const status = c.req.query('status') || 'pending'
  const list = (status === 'all' ? doctors : doctors.filter(d => d.approvalStatus === status))
    .map(d => ({
      id: d.id, name: d.name, email: d.email, phone: d.phone,
      specialization: d.specialization, qualification: d.qualification,
      licenseNumber: d.licenseNumber, hospitalName: d.hospitalName,
      consultationFee: d.consultationFee, approvalStatus: d.approvalStatus,
      isApproved: d.isApproved, createdAt: d.createdAt
    }))
  return c.json({ success: true, data: list })
})

adminRoutes.put('/doctor-approvals/:id', async (c) => {
  const { status } = await c.req.json()
  const doc = doctors.find(d => d.id === c.req.param('id'))
  if (!doc) return c.json({ success: false, message: 'Doctor not found' }, 404)
  doc.approvalStatus = status
  doc.isApproved = status === 'approved'
  return c.json({ success: true, message: `Doctor ${status}`, data: { id: doc.id, status } })
})

// ─── Package Pricing Management ─────────────────────────────────────────────
adminRoutes.get('/packages', (c) => {
  return c.json({ success: true, data: packagePlans })
})

// Alias: /plans → /packages (backward compat)
adminRoutes.get('/plans', (c) => {
  return c.json({ success: true, data: packagePlans })
})

adminRoutes.put('/packages/:id', async (c) => {
  const body = await c.req.json()
  const plan = packagePlans.find(p => p.id === c.req.param('id'))
  if (!plan) return c.json({ success: false, message: 'Package plan not found' }, 404)

  const { name, price, duration, features, isActive } = body
  if (name !== undefined) plan.name = name
  if (price !== undefined) plan.price = parseFloat(price)
  if (duration !== undefined) plan.duration = duration
  if (features !== undefined) plan.features = features
  if (isActive !== undefined) plan.isActive = isActive
  plan.updatedAt = new Date().toISOString()

  return c.json({ success: true, message: 'Package plan updated', data: plan })
})

adminRoutes.post('/packages', async (c) => {
  const { name, type, price, duration, features } = await c.req.json()
  if (!name || !type || !price) {
    return c.json({ success: false, message: 'name, type, price required' }, 400)
  }
  const newPlan = {
    id: `plan_${generateId('')}`,
    name, type, price: parseFloat(price),
    duration: duration || '1 month',
    features: features || [],
    isActive: true,
    updatedAt: new Date().toISOString()
  }
  packagePlans.push(newPlan as any)
  return c.json({ success: true, message: 'Package plan created', data: newPlan }, 201)
})

// ─── Commission Settings ────────────────────────────────────────────────────
adminRoutes.get('/commission', (c) => {
  return c.json({
    success: true,
    data: {
      commissionRate: COMMISSION_RATE,
      commissionPercent: `${COMMISSION_RATE * 100}%`,
      description: 'Platform takes 10% from each booking. Caretaker receives 90%.',
      totalCommissionEarned: payments.filter(p => p.status === 'completed').reduce((s, p) => s + p.commissionAmount, 0),
      totalCaretakerPayouts: payments.filter(p => p.status === 'completed').reduce((s, p) => s + p.caretakerEarnings, 0)
    }
  })
})

// ─── Revenue Analytics ──────────────────────────────────────────────────────
adminRoutes.get('/analytics/revenue', (c) => {
  const completed = payments.filter(p => p.status === 'completed')
  const monthly: Record<string, { gross: number; commission: number; caretakerEarnings: number }> = {}
  completed.forEach(p => {
    const m = p.createdAt.substring(0, 7)
    if (!monthly[m]) monthly[m] = { gross: 0, commission: 0, caretakerEarnings: 0 }
    monthly[m].gross += p.amount
    monthly[m].commission += p.commissionAmount
    monthly[m].caretakerEarnings += p.caretakerEarnings
  })

  return c.json({
    success: true,
    data: {
      commissionRate: COMMISSION_RATE,
      commissionPercent: '10%',
      monthly,
      total: completed.reduce((s, p) => s + p.amount, 0),
      totalCommission: completed.reduce((s, p) => s + p.commissionAmount, 0),
      totalCaretakerEarnings: completed.reduce((s, p) => s + p.caretakerEarnings, 0),
      byPlan: {
        basic: payments.filter(p => p.plan === 'basic' && p.status === 'completed').reduce((s, p) => s + p.amount, 0),
        premium: payments.filter(p => p.plan === 'premium' && p.status === 'completed').reduce((s, p) => s + p.amount, 0),
        emergency: payments.filter(p => p.plan === 'emergency' && p.status === 'completed').reduce((s, p) => s + p.amount, 0)
      }
    }
  })
})

// ─── Analytics – Bookings ───────────────────────────────────────────────────
adminRoutes.get('/analytics/bookings', (c) => {
  return c.json({
    success: true,
    data: {
      total: bookings.length,
      byStatus: {
        pending: bookings.filter(b => b.status === 'pending').length,
        accepted: bookings.filter(b => b.status === 'accepted').length,
        ongoing: bookings.filter(b => b.status === 'ongoing').length,
        completed: bookings.filter(b => b.status === 'completed').length,
        cancelled: bookings.filter(b => b.status === 'cancelled').length
      },
      byCategory: {
        hourly: bookings.filter(b => b.bookingCategory === 'hourly').length,
        short_term_daily: bookings.filter(b => b.bookingCategory === 'short_term_daily').length,
        long_term_weekly: bookings.filter(b => b.bookingCategory === 'long_term_weekly').length,
        long_term_monthly: bookings.filter(b => b.bookingCategory === 'long_term_monthly').length
      },
      topCaretakers: caretakers.sort((a, b) => b.totalBookings - a.totalBookings).slice(0, 5).map(ct => ({
        id: ct.id, name: ct.name, gender: ct.gender,
        totalBookings: ct.totalBookings, totalEarnings: ct.totalEarnings, rating: ct.rating
      }))
    }
  })
})

// ─── Complaint Management ────────────────────────────────────────────────────
adminRoutes.get('/complaints', (c) => {
  return c.json({
    success: true,
    data: [
      { id: 'c001', userId: 'u002', subject: 'Caretaker arrived late', status: 'open', priority: 'medium', createdAt: '2024-04-20T10:00:00Z' },
      { id: 'c002', userId: 'u005', subject: 'Medicine reminder not working', status: 'resolved', priority: 'high', createdAt: '2024-04-18T14:00:00Z' },
      { id: 'c003', userId: 'u002', subject: 'Incorrect payment amount charged', status: 'open', priority: 'high', createdAt: '2024-04-22T09:00:00Z' }
    ]
  })
})

// ─── GIS Map Locations ──────────────────────────────────────────────────────
adminRoutes.get('/map/locations', (c) => {
  const caretakerLocations = caretakers.filter(ct => ct.lat && ct.lng).map(ct => ({
    id: ct.id, name: ct.name, type: 'caretaker', gender: ct.gender,
    lat: ct.lat, lng: ct.lng, area: ct.area,
    isAvailable: ct.isAvailable, rating: ct.rating, totalBookings: ct.totalBookings
  }))
  const patientLocations = patients.filter(p => p.lat && p.lng).map(p => ({
    id: p.id, name: p.name, type: 'patient',
    lat: p.lat, lng: p.lng, address: p.address
  }))
  return c.json({ success: true, data: { caretakers: caretakerLocations, patients: patientLocations } })
})

export default adminRoutes
