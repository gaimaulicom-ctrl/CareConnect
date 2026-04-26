/**
 * User Routes - Profile management, user CRUD
 */
import { Hono } from 'hono'
import { users } from '../utils/db'

const userRoutes = new Hono()

// GET /api/users
userRoutes.get('/', (c) => {
  const page = parseInt(c.req.query('page') || '1')
  const limit = parseInt(c.req.query('limit') || '10')
  const role = c.req.query('role')
  const search = c.req.query('search')

  let filtered = users.map(u => ({ ...u, password: undefined, otp: undefined }))
  if (role) filtered = filtered.filter(u => u.role === role)
  if (search) filtered = filtered.filter(u => u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()))

  const total = filtered.length
  const data = filtered.slice((page - 1) * limit, page * limit)

  return c.json({ success: true, data, pagination: { total, page, limit, pages: Math.ceil(total / limit) } })
})

// GET /api/users/:id
userRoutes.get('/:id', (c) => {
  const user = users.find(u => u.id === c.req.param('id'))
  if (!user) return c.json({ success: false, message: 'User not found' }, 404)
  const { password, otp, otpExpiry, ...safe } = user
  return c.json({ success: true, data: safe })
})

// PUT /api/users/:id
userRoutes.put('/:id', async (c) => {
  const id = c.req.param('id')
  const body = await c.req.json()
  const idx = users.findIndex(u => u.id === id)
  if (idx === -1) return c.json({ success: false, message: 'User not found' }, 404)

  const allowedFields = ['name', 'phone', 'city', 'area', 'lat', 'lng', 'avatar']
  allowedFields.forEach(f => { if (body[f] !== undefined) (users[idx] as any)[f] = body[f] })

  const { password, otp, otpExpiry, ...safe } = users[idx]
  return c.json({ success: true, message: 'Profile updated', data: safe })
})

// DELETE /api/users/:id (Admin only)
userRoutes.delete('/:id', (c) => {
  const idx = users.findIndex(u => u.id === c.req.param('id'))
  if (idx === -1) return c.json({ success: false, message: 'User not found' }, 404)
  users[idx].isActive = false
  return c.json({ success: true, message: 'User deactivated' })
})

// GET /api/users/stats/summary (Admin dashboard stats)
userRoutes.get('/stats/summary', (c) => {
  return c.json({
    success: true,
    data: {
      total: users.length,
      byRole: {
        super_admin: users.filter(u => u.role === 'super_admin').length,
        doctor: users.filter(u => u.role === 'doctor').length,
        caretaker: users.filter(u => u.role === 'caretaker').length,
        family_member: users.filter(u => u.role === 'family_member').length,
        patient: users.filter(u => u.role === 'patient').length
      },
      active: users.filter(u => u.isActive).length,
      verified: users.filter(u => u.isVerified).length
    }
  })
})

export default userRoutes
