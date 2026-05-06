import { Hono } from 'hono'
import { notifications } from '../utils/db'
import { generateId } from '../utils/jwt'

const notificationRoutes = new Hono()

notificationRoutes.get('/', (c) => {
  const userId = c.req.query('userId')
  const type = c.req.query('type')
  const unread = c.req.query('unread')
  let filtered = [...notifications]
  if (userId) filtered = filtered.filter(n => n.userId === userId)
  if (type) filtered = filtered.filter(n => n.type === type)
  if (unread === 'true') filtered = filtered.filter(n => !n.isRead)
  filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return c.json({ success: true, data: filtered.slice(0, 50), unreadCount: filtered.filter(n => !n.isRead).length })
})

// ── specific route BEFORE parameterised /:id/read ──────────────────────────
notificationRoutes.put('/mark-all-read', async (c) => {
  let userId: string | undefined
  try {
    const body = await c.req.json()
    userId = body?.userId
  } catch {
    // body is optional – fall back to query param
    userId = c.req.query('userId')
  }
  if (userId) {
    notifications.filter(n => n.userId === userId).forEach(n => n.isRead = true)
  } else {
    notifications.forEach(n => n.isRead = true)
  }
  return c.json({ success: true, message: 'All notifications marked as read' })
})

// ── parameterised route AFTER specific routes ────────────────────────────────
notificationRoutes.put('/:id/read', (c) => {
  const notif = notifications.find(n => n.id === c.req.param('id'))
  if (!notif) return c.json({ success: false, message: 'Not found' }, 404)
  notif.isRead = true
  return c.json({ success: true, message: 'Marked as read' })
})

notificationRoutes.post('/', async (c) => {
  const body = await c.req.json()
  const { userId, title, message, type } = body
  if (!userId || !title || !message) return c.json({ success: false, message: 'userId, title, message required' }, 400)
  const newNotif = {
    id: generateId('n'), userId, title, message,
    type: (type || 'system') as any, isRead: false, createdAt: new Date().toISOString()
  }
  notifications.push(newNotif)
  return c.json({ success: true, data: newNotif }, 201)
})

export default notificationRoutes
