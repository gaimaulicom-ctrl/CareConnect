/**
 * Doctor Routes - Browse doctors, consultations, approvals
 */
import { Hono } from 'hono'
import { doctors } from '../utils/db'

const doctorRoutes = new Hono()

// GET /api/doctors
doctorRoutes.get('/', (c) => {
  const page = parseInt(c.req.query('page') || '1')
  const limit = parseInt(c.req.query('limit') || '10')
  const specialization = c.req.query('specialization')
  const approved = c.req.query('approved')
  const search = c.req.query('search')

  let filtered = doctors.map(d => ({ ...d, password: undefined, otp: undefined }))
  if (specialization) filtered = filtered.filter(d => d.specialization.toLowerCase().includes(specialization.toLowerCase()))
  if (approved !== undefined) filtered = filtered.filter(d => d.isApproved === (approved === 'true'))
  if (search) filtered = filtered.filter(d => d.name.toLowerCase().includes(search.toLowerCase()) || d.specialization.toLowerCase().includes(search.toLowerCase()))

  const total = filtered.length
  const data = filtered.slice((page - 1) * limit, page * limit)
  return c.json({ success: true, data, pagination: { total, page, limit, pages: Math.ceil(total / limit) } })
})

// GET /api/doctors/:id
doctorRoutes.get('/:id', (c) => {
  const doc = doctors.find(d => d.id === c.req.param('id'))
  if (!doc) return c.json({ success: false, message: 'Doctor not found' }, 404)
  const { password, otp, ...safe } = doc
  return c.json({ success: true, data: safe })
})

// PUT /api/doctors/:id/approve (Admin)
doctorRoutes.put('/:id/approve', async (c) => {
  const { status, notes } = await c.req.json()
  const doc = doctors.find(d => d.id === c.req.param('id'))
  if (!doc) return c.json({ success: false, message: 'Doctor not found' }, 404)
  doc.approvalStatus = status
  doc.isApproved = status === 'approved'
  return c.json({ success: true, message: `Doctor ${status} successfully`, data: { id: doc.id, status } })
})

// GET /api/doctors/specializations/list
doctorRoutes.get('/specializations/list', (c) => {
  const specializations = [
    'Geriatric Medicine', 'Neurology', 'Cardiology', 'Orthopedics',
    'Endocrinology', 'Nephrology', 'Pulmonology', 'Ophthalmology',
    'Psychiatry', 'Oncology', 'General Medicine', 'Physiotherapy'
  ]
  return c.json({ success: true, data: specializations })
})

// GET /api/doctors/:id/slots - Available time slots
doctorRoutes.get('/:id/slots', (c) => {
  const doc = doctors.find(d => d.id === c.req.param('id'))
  if (!doc) return c.json({ success: false, message: 'Doctor not found' }, 404)
  return c.json({ success: true, data: { slots: doc.availableSlots, consultationFee: doc.consultationFee } })
})

export default doctorRoutes
