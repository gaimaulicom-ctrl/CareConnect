import { Hono } from 'hono'
import { users, caretakers, doctors, bookings, payments, reviews, emergencyLogs, patients } from '../utils/db'

const adminRoutes = new Hono()

// Admin Dashboard Stats
adminRoutes.get('/dashboard', (c) => {
  const totalRevenue = payments.filter(p => p.status === 'completed').reduce((s, p) => s + p.amount, 0)
  const thisMonthRevenue = payments.filter(p => p.status === 'completed' && p.createdAt.startsWith('2024-04')).reduce((s, p) => s + p.amount, 0)

  return c.json({
    success: true,
    data: {
      users: {
        total: users.length,
        doctors: users.filter(u => u.role === 'doctor').length,
        caretakers: users.filter(u => u.role === 'caretaker').length,
        families: users.filter(u => u.role === 'family_member').length,
        patients: patients.length,
        newThisMonth: users.filter(u => u.createdAt.startsWith('2024-04')).length
      },
      bookings: {
        total: bookings.length,
        pending: bookings.filter(b => b.status === 'pending').length,
        ongoing: bookings.filter(b => b.status === 'ongoing').length,
        completed: bookings.filter(b => b.status === 'completed').length,
        cancelled: bookings.filter(b => b.status === 'cancelled').length
      },
      revenue: {
        total: totalRevenue,
        thisMonth: thisMonthRevenue,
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
        { type: 'booking', message: 'New booking from Priya Mehta', time: '2 hours ago' },
        { type: 'kyc', message: 'KYC submission by Rajan Singh', time: '5 hours ago' },
        { type: 'emergency', message: 'SOS alert resolved for Ramesh Kumar', time: '1 day ago' },
        { type: 'payment', message: '₹25,000 payment received', time: '2 days ago' },
        { type: 'review', message: 'New 5-star review for Sunita Devi', time: '3 days ago' }
      ]
    }
  })
})

// KYC Management
adminRoutes.get('/kyc', (c) => {
  const status = c.req.query('status') || 'pending'
  const list = caretakers.filter(ct => ct.kycStatus === status).map(ct => ({
    id: ct.id, name: ct.name, email: ct.email, phone: ct.phone,
    area: ct.area, city: ct.city, kycStatus: ct.kycStatus,
    skills: ct.skills, experience: ct.experience, createdAt: ct.createdAt
  }))
  return c.json({ success: true, data: list })
})

adminRoutes.put('/kyc/:id', async (c) => {
  const { status, notes } = await c.req.json()
  const ct = caretakers.find(c => c.id === c.req.param('id'))
  if (!ct) return c.json({ success: false, message: 'Caretaker not found' }, 404)
  ct.kycStatus = status
  ct.isKYCVerified = status === 'approved'
  return c.json({ success: true, message: `KYC ${status}`, data: { id: ct.id, kycStatus: ct.kycStatus } })
})

// Doctor Approval
adminRoutes.get('/doctor-approvals', (c) => {
  const pending = doctors.filter(d => d.approvalStatus === 'pending').map(d => ({
    id: d.id, name: d.name, email: d.email, phone: d.phone,
    specialization: d.specialization, qualification: d.qualification,
    licenseNumber: d.licenseNumber, hospitalName: d.hospitalName,
    approvalStatus: d.approvalStatus, createdAt: d.createdAt
  }))
  return c.json({ success: true, data: pending })
})

adminRoutes.put('/doctor-approvals/:id', async (c) => {
  const { status } = await c.req.json()
  const doc = doctors.find(d => d.id === c.req.param('id'))
  if (!doc) return c.json({ success: false, message: 'Doctor not found' }, 404)
  doc.approvalStatus = status
  doc.isApproved = status === 'approved'
  return c.json({ success: true, message: `Doctor ${status}`, data: { id: doc.id, status } })
})

// Revenue Analytics
adminRoutes.get('/analytics/revenue', (c) => {
  const monthly: Record<string, number> = {}
  payments.filter(p => p.status === 'completed').forEach(p => {
    const m = p.createdAt.substring(0, 7)
    monthly[m] = (monthly[m] || 0) + p.amount
  })

  return c.json({
    success: true,
    data: {
      monthly,
      total: payments.filter(p => p.status === 'completed').reduce((s, p) => s + p.amount, 0),
      byPlan: {
        basic: payments.filter(p => p.plan === 'basic' && p.status === 'completed').reduce((s, p) => s + p.amount, 0),
        premium: payments.filter(p => p.plan === 'premium' && p.status === 'completed').reduce((s, p) => s + p.amount, 0),
        emergency: payments.filter(p => p.plan === 'emergency' && p.status === 'completed').reduce((s, p) => s + p.amount, 0)
      }
    }
  })
})

// Complaint Management
adminRoutes.get('/complaints', (c) => {
  // Simulated complaints
  return c.json({
    success: true,
    data: [
      { id: 'c001', userId: 'u002', subject: 'Caretaker arrived late', status: 'open', priority: 'medium', createdAt: '2024-04-20T10:00:00Z' },
      { id: 'c002', userId: 'u005', subject: 'Medicine reminder not working', status: 'resolved', priority: 'high', createdAt: '2024-04-18T14:00:00Z' }
    ]
  })
})

// GIS - Map data for all users
adminRoutes.get('/map/locations', (c) => {
  const caretakerLocations = caretakers.filter(ct => ct.lat && ct.lng).map(ct => ({
    id: ct.id, name: ct.name, type: 'caretaker',
    lat: ct.lat, lng: ct.lng, area: ct.area,
    isAvailable: ct.isAvailable, rating: ct.rating
  }))
  const patientLocations = patients.filter(p => p.lat && p.lng).map(p => ({
    id: p.id, name: p.name, type: 'patient',
    lat: p.lat, lng: p.lng, address: p.address
  }))
  return c.json({ success: true, data: { caretakers: caretakerLocations, patients: patientLocations } })
})

export default adminRoutes
