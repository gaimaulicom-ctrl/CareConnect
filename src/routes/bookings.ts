import { Hono } from 'hono'
import { bookings, caretakers, patients, notifications } from '../utils/db'
import { generateId } from '../utils/jwt'

const bookingRoutes = new Hono()

bookingRoutes.get('/', (c) => {
  const page = parseInt(c.req.query('page') || '1')
  const limit = parseInt(c.req.query('limit') || '10')
  const status = c.req.query('status')
  const patientId = c.req.query('patientId')
  const caretakerId = c.req.query('caretakerId')
  const familyMemberId = c.req.query('familyMemberId')

  let filtered = [...bookings]
  if (status) filtered = filtered.filter(b => b.status === status)
  if (patientId) filtered = filtered.filter(b => b.patientId === patientId)
  if (caretakerId) filtered = filtered.filter(b => b.caretakerId === caretakerId)
  if (familyMemberId) filtered = filtered.filter(b => b.familyMemberId === familyMemberId)

  const enriched = filtered.map(b => {
    const ct = caretakers.find(c => c.id === b.caretakerId)
    const pt = patients.find(p => p.id === b.patientId)
    return { ...b, caretakerName: ct?.name || 'Unknown', caretakerRating: ct?.rating, patientName: pt?.name || 'Unknown', patientAge: pt?.age }
  })

  const total = enriched.length
  const data = enriched.slice((page - 1) * limit, page * limit)
  return c.json({ success: true, data, pagination: { total, page, limit, pages: Math.ceil(total / limit) } })
})

bookingRoutes.post('/', async (c) => {
  const body = await c.req.json()
  const { patientId, caretakerId, familyMemberId, type, startDate, endDate, startTime, endTime, notes, address } = body

  if (!patientId || !caretakerId || !familyMemberId || !type || !startDate) {
    return c.json({ success: false, message: 'Missing required fields' }, 400)
  }

  const ct = caretakers.find(c => c.id === caretakerId)
  if (!ct) return c.json({ success: false, message: 'Caretaker not found' }, 404)

  let totalAmount = 0
  if (type === 'hourly' && startTime && endTime) {
    const hours = (new Date(`2024-01-01 ${endTime}`).getTime() - new Date(`2024-01-01 ${startTime}`).getTime()) / 3600000
    totalAmount = Math.max(1, hours) * ct.hourlyRate
  } else if (type === 'daily') {
    const days = Math.max(1, (new Date(endDate).getTime() - new Date(startDate).getTime()) / 86400000 + 1)
    totalAmount = days * ct.dailyRate
  } else if (type === 'monthly') {
    const months = Math.max(1, Math.round((new Date(endDate).getTime() - new Date(startDate).getTime()) / (30 * 86400000)))
    totalAmount = months * ct.monthlyRate
  }

  const newBooking = {
    id: generateId('b'), patientId, caretakerId, familyMemberId,
    type: type as any, status: 'pending' as const,
    startDate, endDate: endDate || startDate, startTime, endTime,
    totalAmount, isPaid: false, notes: notes || '',
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), address: address || ''
  }

  bookings.push(newBooking)
  notifications.push({
    id: generateId('n'), userId: caretakerId,
    title: 'New Booking Request',
    message: `New ${type} booking request from ${startDate}`,
    type: 'booking', isRead: false, createdAt: new Date().toISOString()
  })

  return c.json({ success: true, message: 'Booking created successfully', data: newBooking }, 201)
})

bookingRoutes.get('/stats/summary', (c) => {
  return c.json({
    success: true,
    data: {
      total: bookings.length,
      pending: bookings.filter(b => b.status === 'pending').length,
      ongoing: bookings.filter(b => b.status === 'ongoing').length,
      completed: bookings.filter(b => b.status === 'completed').length,
      cancelled: bookings.filter(b => b.status === 'cancelled').length,
      totalRevenue: bookings.filter(b => b.isPaid).reduce((sum, b) => sum + b.totalAmount, 0)
    }
  })
})

bookingRoutes.get('/calendar/:userId', (c) => {
  const userId = c.req.param('userId')
  const month = c.req.query('month') || new Date().toISOString().substring(0, 7)
  const userBookings = bookings.filter(b => (b.familyMemberId === userId || b.caretakerId === userId) && b.startDate.startsWith(month))
  const events = userBookings.map(b => {
    const ct = caretakers.find(c => c.id === b.caretakerId)
    return {
      id: b.id, title: `${ct?.name || 'Caretaker'} - ${b.type}`,
      start: b.startDate, end: b.endDate, status: b.status,
      color: b.status === 'ongoing' ? '#22c55e' : b.status === 'pending' ? '#f97316' : b.status === 'completed' ? '#3b82f6' : '#ef4444'
    }
  })
  return c.json({ success: true, data: events })
})

bookingRoutes.get('/:id', (c) => {
  const booking = bookings.find(b => b.id === c.req.param('id'))
  if (!booking) return c.json({ success: false, message: 'Booking not found' }, 404)
  const ct = caretakers.find(c => c.id === booking.caretakerId)
  const pt = patients.find(p => p.id === booking.patientId)
  return c.json({ success: true, data: { ...booking, caretaker: ct ? { ...ct, password: undefined } : null, patient: pt } })
})

bookingRoutes.put('/:id/status', async (c) => {
  const { status, notes } = await c.req.json()
  const booking = bookings.find(b => b.id === c.req.param('id'))
  if (!booking) return c.json({ success: false, message: 'Booking not found' }, 404)

  const validTransitions: Record<string, string[]> = {
    pending: ['accepted', 'cancelled'], accepted: ['ongoing', 'cancelled'],
    ongoing: ['completed'], completed: [], cancelled: []
  }
  if (!validTransitions[booking.status]?.includes(status)) {
    return c.json({ success: false, message: `Cannot change from ${booking.status} to ${status}` }, 400)
  }

  booking.status = status
  booking.updatedAt = new Date().toISOString()
  if (notes) booking.notes += ` | ${notes}`

  notifications.push({
    id: generateId('n'), userId: booking.familyMemberId,
    title: `Booking ${status.charAt(0).toUpperCase() + status.slice(1)}`,
    message: `Your booking has been ${status}`,
    type: 'booking', isRead: false, createdAt: new Date().toISOString()
  })

  return c.json({ success: true, message: `Booking ${status}`, data: booking })
})

export default bookingRoutes
