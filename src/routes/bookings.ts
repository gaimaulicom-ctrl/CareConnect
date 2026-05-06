import { Hono } from 'hono'
import { bookings, caretakers, patients, notifications, COMMISSION_RATE, calcCommission } from '../utils/db'
import { generateId } from '../utils/jwt'

const bookingRoutes = new Hono()

// ─── GET /api/bookings ──────────────────────────────────────────────────────
bookingRoutes.get('/', (c) => {
  const page = parseInt(c.req.query('page') || '1')
  const limit = parseInt(c.req.query('limit') || '20')
  const status = c.req.query('status')
  const patientId = c.req.query('patientId')
  const caretakerId = c.req.query('caretakerId')
  const familyMemberId = c.req.query('familyMemberId')
  const category = c.req.query('category') // short_term_daily | long_term_weekly | long_term_monthly | hourly

  let filtered = [...bookings]
  if (status) filtered = filtered.filter(b => b.status === status)
  if (patientId) filtered = filtered.filter(b => b.patientId === patientId)
  if (caretakerId) filtered = filtered.filter(b => b.caretakerId === caretakerId)
  if (familyMemberId) filtered = filtered.filter(b => b.familyMemberId === familyMemberId)
  if (category) filtered = filtered.filter(b => b.bookingCategory === category)

  filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  const enriched = filtered.map(b => {
    const ct = caretakers.find(c => c.id === b.caretakerId)
    const pt = patients.find(p => p.id === b.patientId)
    return {
      ...b,
      caretakerName: ct?.name || 'Unknown',
      caretakerGender: ct?.gender || 'unknown',
      caretakerRating: ct?.rating,
      patientName: pt?.name || 'Unknown',
      patientAge: pt?.age,
      commissionRate: COMMISSION_RATE,
      commissionPercent: `${COMMISSION_RATE * 100}%`
    }
  })

  const total = enriched.length
  const data = enriched.slice((page - 1) * limit, page * limit)
  return c.json({
    success: true,
    data,
    commissionRate: COMMISSION_RATE,
    pagination: { total, page, limit, pages: Math.ceil(total / limit) }
  })
})

// ─── POST /api/bookings ─────────────────────────────────────────────────────
bookingRoutes.post('/', async (c) => {
  const body = await c.req.json()
  const {
    patientId, caretakerId, familyMemberId,
    bookingCategory, // short_term_daily | long_term_weekly | long_term_monthly | hourly
    startDate, endDate, startTime, endTime, notes, address
  } = body

  if (!patientId || !caretakerId || !familyMemberId || !bookingCategory || !startDate) {
    return c.json({ success: false, message: 'Missing required fields: patientId, caretakerId, familyMemberId, bookingCategory, startDate' }, 400)
  }

  const validCategories = ['short_term_daily', 'long_term_weekly', 'long_term_monthly', 'hourly']
  if (!validCategories.includes(bookingCategory)) {
    return c.json({ success: false, message: 'Invalid bookingCategory. Use: short_term_daily | long_term_weekly | long_term_monthly | hourly' }, 400)
  }

  const ct = caretakers.find(c => c.id === caretakerId)
  if (!ct) return c.json({ success: false, message: 'Caretaker not found' }, 404)

  // ── Calculate amount based on category ──
  let totalAmount = 0
  let type: 'hourly' | 'daily' | 'weekly' | 'monthly' = 'daily'

  if (bookingCategory === 'hourly') {
    type = 'hourly'
    if (!startTime || !endTime) {
      return c.json({ success: false, message: 'startTime and endTime required for hourly booking' }, 400)
    }
    const hours = (new Date(`2024-01-01T${endTime}:00`).getTime() - new Date(`2024-01-01T${startTime}:00`).getTime()) / 3600000
    totalAmount = Math.max(1, hours) * ct.hourlyRate

  } else if (bookingCategory === 'short_term_daily') {
    type = 'daily'
    const end = endDate ? new Date(endDate) : new Date(startDate)
    const start = new Date(startDate)
    const days = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1)
    totalAmount = days * ct.dailyRate

  } else if (bookingCategory === 'long_term_weekly') {
    type = 'weekly'
    // 1 week flat rate
    totalAmount = ct.weeklyRate || ct.dailyRate * 7

  } else if (bookingCategory === 'long_term_monthly') {
    type = 'monthly'
    // Calculate months
    const end = endDate ? new Date(endDate) : new Date(startDate)
    const start = new Date(startDate)
    const months = Math.max(1, Math.round((end.getTime() - start.getTime()) / (30 * 86400000)))
    totalAmount = months * ct.monthlyRate
  }

  totalAmount = Math.round(totalAmount)
  const { commissionAmount, caretakerEarnings } = calcCommission(totalAmount)

  const newBooking = {
    id: generateId('b'),
    patientId, caretakerId, familyMemberId,
    bookingCategory: bookingCategory as any,
    type,
    status: 'pending' as const,
    startDate,
    endDate: endDate || startDate,
    startTime, endTime,
    totalAmount,
    commissionAmount,
    caretakerEarnings,
    isPaid: false,
    notes: notes || '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    address: address || ''
  }

  bookings.push(newBooking)

  // Notify caretaker
  notifications.push({
    id: generateId('n'),
    userId: caretakerId,
    title: 'New Booking Request',
    message: `New ${bookingCategory.replace(/_/g, ' ')} booking – ₹${caretakerEarnings.toLocaleString('en-IN')} earnings (after 10% platform fee)`,
    type: 'booking',
    isRead: false,
    createdAt: new Date().toISOString()
  })

  return c.json({
    success: true,
    message: 'Booking created successfully',
    data: {
      ...newBooking,
      commissionRate: COMMISSION_RATE,
      commissionPercent: '10%',
      breakdown: {
        totalBilled: totalAmount,
        platformCommission: commissionAmount,
        caretakerEarnings
      }
    }
  }, 201)
})

// ─── GET /api/bookings/stats/summary ───────────────────────────────────────
bookingRoutes.get('/stats/summary', (c) => {
  const completedRevenue = bookings.filter(b => b.isPaid).reduce((s, b) => s + b.totalAmount, 0)
  const totalCommission = bookings.filter(b => b.isPaid).reduce((s, b) => s + b.commissionAmount, 0)
  const totalCaretakerEarnings = bookings.filter(b => b.isPaid).reduce((s, b) => s + b.caretakerEarnings, 0)

  return c.json({
    success: true,
    data: {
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
        long_term_monthly: bookings.filter(b => b.bookingCategory === 'long_term_monthly').length,
      },
      revenue: {
        total: completedRevenue,
        platformCommission: totalCommission,
        caretakerEarnings: totalCaretakerEarnings,
        commissionRate: `${COMMISSION_RATE * 100}%`
      }
    }
  })
})

// ─── GET /api/bookings/calendar/:userId ────────────────────────────────────
bookingRoutes.get('/calendar/:userId', (c) => {
  const userId = c.req.param('userId')
  const month = c.req.query('month') || new Date().toISOString().substring(0, 7)
  const userBookings = bookings.filter(b =>
    (b.familyMemberId === userId || b.caretakerId === userId) &&
    b.startDate.startsWith(month)
  )
  const events = userBookings.map(b => {
    const ct = caretakers.find(c => c.id === b.caretakerId)
    return {
      id: b.id,
      title: `${ct?.name || 'Caretaker'} – ${b.bookingCategory?.replace(/_/g, ' ') || b.type}`,
      start: b.startDate,
      end: b.endDate,
      status: b.status,
      amount: b.totalAmount,
      color: b.status === 'ongoing' ? '#22c55e' : b.status === 'pending' ? '#f97316' : b.status === 'accepted' ? '#3b82f6' : b.status === 'completed' ? '#8b5cf6' : '#ef4444'
    }
  })
  return c.json({ success: true, data: events })
})

// ─── GET /api/bookings/:id ──────────────────────────────────────────────────
bookingRoutes.get('/:id', (c) => {
  const booking = bookings.find(b => b.id === c.req.param('id'))
  if (!booking) return c.json({ success: false, message: 'Booking not found' }, 404)
  const ct = caretakers.find(c => c.id === booking.caretakerId)
  const pt = patients.find(p => p.id === booking.patientId)
  return c.json({
    success: true,
    data: {
      ...booking,
      commissionRate: COMMISSION_RATE,
      commissionPercent: '10%',
      caretaker: ct ? { ...ct, password: undefined } : null,
      patient: pt,
      breakdown: {
        totalBilled: booking.totalAmount,
        platformCommission: booking.commissionAmount,
        caretakerEarnings: booking.caretakerEarnings
      }
    }
  })
})

// ─── PUT /api/bookings/:id/status ──────────────────────────────────────────
bookingRoutes.put('/:id/status', async (c) => {
  const { status, notes } = await c.req.json()
  const booking = bookings.find(b => b.id === c.req.param('id'))
  if (!booking) return c.json({ success: false, message: 'Booking not found' }, 404)

  const validTransitions: Record<string, string[]> = {
    pending: ['accepted', 'cancelled'],
    accepted: ['ongoing', 'cancelled'],
    ongoing: ['completed'],
    completed: [],
    cancelled: []
  }

  if (!validTransitions[booking.status]?.includes(status)) {
    return c.json({ success: false, message: `Cannot change from ${booking.status} to ${status}` }, 400)
  }

  booking.status = status
  booking.updatedAt = new Date().toISOString()
  if (notes) booking.notes += ` | ${notes}`

  // Update caretaker earnings on completion
  if (status === 'completed') {
    const ct = caretakers.find(x => x.id === booking.caretakerId)
    if (ct) {
      ct.totalEarnings = (ct.totalEarnings || 0) + booking.caretakerEarnings
      ct.totalBookings = (ct.totalBookings || 0) + 1
    }
  }

  notifications.push({
    id: generateId('n'),
    userId: booking.familyMemberId,
    title: `Booking ${status.charAt(0).toUpperCase() + status.slice(1)}`,
    message: `Your booking has been ${status}`,
    type: 'booking',
    isRead: false,
    createdAt: new Date().toISOString()
  })

  return c.json({
    success: true,
    message: `Booking ${status}`,
    data: {
      ...booking,
      breakdown: {
        totalBilled: booking.totalAmount,
        platformCommission: booking.commissionAmount,
        caretakerEarnings: booking.caretakerEarnings
      }
    }
  })
})

// ─── GET /api/bookings/caretaker/:id/earnings ──────────────────────────────
bookingRoutes.get('/caretaker/:id/earnings', (c) => {
  const caretakerId = c.req.param('id')
  const ctBookings = bookings.filter(b => b.caretakerId === caretakerId)
  const paidBookings = ctBookings.filter(b => b.isPaid)

  const monthly: Record<string, { gross: number; commission: number; net: number }> = {}
  paidBookings.forEach(b => {
    const m = b.createdAt.substring(0, 7)
    if (!monthly[m]) monthly[m] = { gross: 0, commission: 0, net: 0 }
    monthly[m].gross += b.totalAmount
    monthly[m].commission += b.commissionAmount
    monthly[m].net += b.caretakerEarnings
  })

  return c.json({
    success: true,
    data: {
      caretakerId,
      totalGross: paidBookings.reduce((s, b) => s + b.totalAmount, 0),
      totalCommission: paidBookings.reduce((s, b) => s + b.commissionAmount, 0),
      totalEarnings: paidBookings.reduce((s, b) => s + b.caretakerEarnings, 0),
      commissionRate: COMMISSION_RATE,
      commissionPercent: '10%',
      totalBookings: ctBookings.length,
      monthly
    }
  })
})

export default bookingRoutes
