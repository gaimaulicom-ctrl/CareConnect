/**
 * Caretaker Routes - Browse, filter, smart match caretakers
 * Supports gender categories: lady (female) / gentleman (male)
 */
import { Hono } from 'hono'
import { caretakers, COMMISSION_RATE } from '../utils/db'

const caretakerRoutes = new Hono()

// ─── GET /api/caretakers ────────────────────────────────────────────────────
caretakerRoutes.get('/', (c) => {
  const page = parseInt(c.req.query('page') || '1')
  const limit = parseInt(c.req.query('limit') || '20')
  const skill = c.req.query('skill')
  const city = c.req.query('city')
  const available = c.req.query('available')
  const gender = c.req.query('gender')        // female (lady) | male (gentleman)
  const minRating = parseFloat(c.req.query('minRating') || '0')
  const maxDailyRate = parseFloat(c.req.query('maxDailyRate') || '99999')
  const kycVerified = c.req.query('kycVerified')
  const search = c.req.query('search')

  let filtered = caretakers.map(ct => ({ ...ct, password: undefined, otp: undefined }))

  if (skill) filtered = filtered.filter(ct => ct.skills.includes(skill))
  if (city) filtered = filtered.filter(ct => ct.city.toLowerCase() === city.toLowerCase())
  if (available !== undefined && available !== '') filtered = filtered.filter(ct => ct.isAvailable === (available === 'true'))
  if (gender) filtered = filtered.filter(ct => ct.gender === gender)
  if (kycVerified !== undefined && kycVerified !== '') filtered = filtered.filter(ct => ct.isKYCVerified === (kycVerified === 'true'))
  if (minRating) filtered = filtered.filter(ct => ct.rating >= minRating)
  if (maxDailyRate < 99999) filtered = filtered.filter(ct => ct.dailyRate <= maxDailyRate)
  if (search) filtered = filtered.filter(ct =>
    ct.name.toLowerCase().includes(search.toLowerCase()) ||
    ct.area.toLowerCase().includes(search.toLowerCase()) ||
    ct.skills.some(s => s.includes(search.toLowerCase()))
  )

  // Sort: available first, then by rating
  filtered.sort((a, b) => {
    if (a.isAvailable !== b.isAvailable) return a.isAvailable ? -1 : 1
    return b.rating - a.rating
  })

  const total = filtered.length
  const data = filtered.slice((page - 1) * limit, page * limit).map(ct => ({
    ...ct,
    genderLabel: ct.gender === 'female' ? 'Lady Caretaker' : 'Gentleman Caretaker',
    weeklyRate: ct.weeklyRate || ct.dailyRate * 7,
    commissionNote: `Platform fee: ${COMMISSION_RATE * 100}% – you earn ${(1 - COMMISSION_RATE) * 100}%`
  }))

  return c.json({
    success: true,
    data,
    pagination: { total, page, limit, pages: Math.ceil(total / limit) },
    filters: { genderOptions: ['female', 'male'], genderLabels: { female: 'Lady Caretaker', male: 'Gentleman Caretaker' } }
  })
})

// ─── GET /api/caretakers/nearby ─────────────────────────────────────────────
caretakerRoutes.get('/nearby', (c) => {
  const lat = parseFloat(c.req.query('lat') || '19.0760')
  const lng = parseFloat(c.req.query('lng') || '72.8777')
  const radius = parseFloat(c.req.query('radius') || '15')
  const gender = c.req.query('gender')

  function haversine(lat1: number, lng1: number, lat2: number, lng2: number) {
    const R = 6371
    const dLat = (lat2 - lat1) * Math.PI / 180
    const dLng = (lng2 - lng1) * Math.PI / 180
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  }

  let nearby = caretakers
    .filter(ct => ct.lat && ct.lng && ct.isAvailable && ct.isKYCVerified)
    .map(ct => ({
      ...ct,
      password: undefined, otp: undefined,
      distance: parseFloat(haversine(lat, lng, ct.lat!, ct.lng!).toFixed(2)),
      genderLabel: ct.gender === 'female' ? 'Lady Caretaker' : 'Gentleman Caretaker',
      weeklyRate: ct.weeklyRate || ct.dailyRate * 7
    }))
    .filter(ct => ct.distance <= radius)

  if (gender) nearby = nearby.filter(ct => ct.gender === gender)
  nearby.sort((a, b) => a.distance - b.distance)

  return c.json({ success: true, data: nearby, count: nearby.length, radius })
})

// ─── GET /api/caretakers/skills/list ────────────────────────────────────────
caretakerRoutes.get('/skills/list', (c) => {
  return c.json({
    success: true,
    data: [
      { id: 'elder_care', label: 'Elder Care', icon: 'fa-user-nurse' },
      { id: 'bedridden_care', label: 'Bedridden Care', icon: 'fa-bed' },
      { id: 'dementia_care', label: 'Dementia Care', icon: 'fa-brain' },
      { id: 'post_surgery', label: 'Post Surgery Care', icon: 'fa-procedures' },
      { id: 'diabetes_care', label: 'Diabetes Care', icon: 'fa-syringe' },
      { id: 'physiotherapy_assist', label: 'Physiotherapy Assist', icon: 'fa-person-walking' },
      { id: 'medication_management', label: 'Medication Mgmt', icon: 'fa-pills' },
      { id: 'wound_care', label: 'Wound Care', icon: 'fa-bandage' },
      { id: 'palliative_care', label: 'Palliative Care', icon: 'fa-heart' },
      { id: 'mobility_support', label: 'Mobility Support', icon: 'fa-wheelchair' }
    ]
  })
})

// ─── GET /api/caretakers/:id ─────────────────────────────────────────────────
caretakerRoutes.get('/:id', (c) => {
  const ct = caretakers.find(x => x.id === c.req.param('id'))
  if (!ct) return c.json({ success: false, message: 'Caretaker not found' }, 404)
  const { password, otp, ...safe } = ct
  return c.json({
    success: true,
    data: {
      ...safe,
      genderLabel: ct.gender === 'female' ? 'Lady Caretaker' : 'Gentleman Caretaker',
      weeklyRate: ct.weeklyRate || ct.dailyRate * 7,
      earningsAfterCommission: {
        hourly: Math.round(ct.hourlyRate * (1 - COMMISSION_RATE)),
        daily: Math.round(ct.dailyRate * (1 - COMMISSION_RATE)),
        weekly: Math.round((ct.weeklyRate || ct.dailyRate * 7) * (1 - COMMISSION_RATE)),
        monthly: Math.round(ct.monthlyRate * (1 - COMMISSION_RATE))
      }
    }
  })
})

// ─── PUT /api/caretakers/:id/availability ───────────────────────────────────
caretakerRoutes.put('/:id/availability', async (c) => {
  const { isAvailable } = await c.req.json()
  const ct = caretakers.find(x => x.id === c.req.param('id'))
  if (!ct) return c.json({ success: false, message: 'Caretaker not found' }, 404)
  ct.isAvailable = isAvailable
  return c.json({ success: true, message: `Availability set to ${isAvailable}`, data: { isAvailable } })
})

// ─── PUT /api/caretakers/:id/profile ────────────────────────────────────────
caretakerRoutes.put('/:id/profile', async (c) => {
  const body = await c.req.json()
  const ct = caretakers.find(x => x.id === c.req.param('id'))
  if (!ct) return c.json({ success: false, message: 'Caretaker not found' }, 404)

  const { bio, skills, languages, hourlyRate, dailyRate, weeklyRate, monthlyRate, gender, certifications } = body
  if (bio !== undefined) ct.bio = bio
  if (skills !== undefined) ct.skills = skills
  if (languages !== undefined) ct.languages = languages
  if (hourlyRate !== undefined) ct.hourlyRate = parseFloat(hourlyRate)
  if (dailyRate !== undefined) ct.dailyRate = parseFloat(dailyRate)
  if (weeklyRate !== undefined) ct.weeklyRate = parseFloat(weeklyRate)
  if (monthlyRate !== undefined) ct.monthlyRate = parseFloat(monthlyRate)
  if (gender !== undefined) ct.gender = gender
  if (certifications !== undefined) ct.certifications = certifications

  const { password, otp, ...safe } = ct
  return c.json({ success: true, message: 'Profile updated', data: safe })
})

export default caretakerRoutes
