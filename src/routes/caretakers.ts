/**
 * Caretaker Routes - Browse, filter, match caretakers
 */
import { Hono } from 'hono'
import { caretakers } from '../utils/db'

const caretakerRoutes = new Hono()

// GET /api/caretakers - List all caretakers with filters
caretakerRoutes.get('/', (c) => {
  const page = parseInt(c.req.query('page') || '1')
  const limit = parseInt(c.req.query('limit') || '10')
  const skill = c.req.query('skill')
  const city = c.req.query('city')
  const available = c.req.query('available')
  const minRating = parseFloat(c.req.query('minRating') || '0')
  const maxRate = parseFloat(c.req.query('maxRate') || '99999')
  const kycVerified = c.req.query('kycVerified')
  const search = c.req.query('search')

  let filtered = caretakers.map(ct => ({ ...ct, password: undefined, otp: undefined }))

  if (skill) filtered = filtered.filter(ct => ct.skills.includes(skill))
  if (city) filtered = filtered.filter(ct => ct.city.toLowerCase() === city.toLowerCase())
  if (available !== undefined) filtered = filtered.filter(ct => ct.isAvailable === (available === 'true'))
  if (kycVerified !== undefined) filtered = filtered.filter(ct => ct.isKYCVerified === (kycVerified === 'true'))
  if (minRating) filtered = filtered.filter(ct => ct.rating >= minRating)
  if (maxRate) filtered = filtered.filter(ct => ct.dailyRate <= maxRate)
  if (search) filtered = filtered.filter(ct => ct.name.toLowerCase().includes(search.toLowerCase()) || ct.area.toLowerCase().includes(search.toLowerCase()))

  const total = filtered.length
  const data = filtered.slice((page - 1) * limit, page * limit)

  return c.json({ success: true, data, pagination: { total, page, limit, pages: Math.ceil(total / limit) } })
})

// GET /api/caretakers/nearby - Smart matching by location
caretakerRoutes.get('/nearby', (c) => {
  const lat = parseFloat(c.req.query('lat') || '19.0760')
  const lng = parseFloat(c.req.query('lng') || '72.8777')
  const radius = parseFloat(c.req.query('radius') || '15') // km

  // Haversine formula
  function getDistance(lat1: number, lng1: number, lat2: number, lng2: number) {
    const R = 6371
    const dLat = (lat2 - lat1) * Math.PI / 180
    const dLng = (lng2 - lng1) * Math.PI / 180
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2)
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
  }

  const nearby = caretakers
    .filter(ct => ct.lat && ct.lng && ct.isAvailable)
    .map(ct => ({
      ...ct,
      password: undefined,
      otp: undefined,
      distance: parseFloat(getDistance(lat, lng, ct.lat!, ct.lng!).toFixed(2))
    }))
    .filter(ct => ct.distance <= radius)
    .sort((a, b) => a.distance - b.distance)

  return c.json({ success: true, data: nearby, count: nearby.length, radius })
})

// GET /api/caretakers/:id
caretakerRoutes.get('/:id', (c) => {
  const id = c.req.param('id')
  const ct = caretakers.find(ct => ct.id === id)
  if (!ct) return c.json({ success: false, message: 'Caretaker not found' }, 404)
  const { password, otp, ...safe } = ct
  return c.json({ success: true, data: safe })
})

// PUT /api/caretakers/:id/availability
caretakerRoutes.put('/:id/availability', async (c) => {
  const { isAvailable } = await c.req.json()
  const id = c.req.param('id')
  const ct = caretakers.find(ct => ct.id === id)
  if (!ct) return c.json({ success: false, message: 'Caretaker not found' }, 404)
  ct.isAvailable = isAvailable
  return c.json({ success: true, message: `Availability updated to ${isAvailable}`, data: { isAvailable } })
})

// GET /api/caretakers/skills/list
caretakerRoutes.get('/skills/list', (c) => {
  const skills = [
    { id: 'elder_care', label: 'Elder Care', icon: 'fa-user-nurse' },
    { id: 'bedridden_care', label: 'Bedridden Care', icon: 'fa-bed' },
    { id: 'dementia_care', label: 'Dementia Care', icon: 'fa-brain' },
    { id: 'post_surgery', label: 'Post Surgery Care', icon: 'fa-procedures' },
    { id: 'diabetes_care', label: 'Diabetes Care', icon: 'fa-syringe' },
    { id: 'physiotherapy_assist', label: 'Physiotherapy Assist', icon: 'fa-person-walking' },
    { id: 'medication_management', label: 'Medication Management', icon: 'fa-pills' },
    { id: 'wound_care', label: 'Wound Care', icon: 'fa-bandage' },
    { id: 'palliative_care', label: 'Palliative Care', icon: 'fa-heart' }
  ]
  return c.json({ success: true, data: skills })
})

export default caretakerRoutes
