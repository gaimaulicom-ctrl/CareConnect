import { Hono } from 'hono'
import { emergencyLogs, patients, notifications, users } from '../utils/db'
import { generateId } from '../utils/jwt'

const emergencyRoutes = new Hono()

emergencyRoutes.get('/', (c) => {
  const patientId = c.req.query('patientId')
  const status = c.req.query('status')
  let filtered = [...emergencyLogs]
  if (patientId) filtered = filtered.filter(e => e.patientId === patientId)
  if (status) filtered = filtered.filter(e => e.status === status)
  filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return c.json({ success: true, data: filtered })
})

emergencyRoutes.post('/sos', async (c) => {
  const body = await c.req.json()
  const { patientId, triggeredBy, location, notes } = body

  if (!patientId || !triggeredBy) {
    return c.json({ success: false, message: 'patientId and triggeredBy required' }, 400)
  }

  const pt = patients.find(p => p.id === patientId)
  if (!pt) return c.json({ success: false, message: 'Patient not found' }, 404)

  const contactsToNotify = [pt.userId, pt.assignedDoctorId, pt.assignedCaretakerId].filter(Boolean) as string[]

  const newLog = {
    id: generateId('e'), patientId, triggeredBy,
    type: 'sos' as const, status: 'active' as const,
    notifiedContacts: contactsToNotify,
    location: location || { lat: pt.lat || 19.076, lng: pt.lng || 72.877 },
    notes: notes || 'SOS triggered by family/patient',
    createdAt: new Date().toISOString()
  }

  emergencyLogs.push(newLog)

  // Notify all contacts
  contactsToNotify.forEach(userId => {
    notifications.push({
      id: generateId('n'), userId,
      title: '🚨 EMERGENCY SOS ALERT',
      message: `${pt.name} has triggered an SOS emergency! Immediate assistance required.`,
      type: 'emergency', isRead: false, createdAt: new Date().toISOString()
    })
  })

  return c.json({
    success: true,
    message: 'SOS triggered. Emergency contacts notified.',
    data: newLog,
    notified: contactsToNotify.length
  }, 201)
})

emergencyRoutes.put('/:id/acknowledge', async (c) => {
  const log = emergencyLogs.find(e => e.id === c.req.param('id'))
  if (!log) return c.json({ success: false, message: 'Emergency log not found' }, 404)
  log.status = 'acknowledged'
  return c.json({ success: true, message: 'Emergency acknowledged', data: log })
})

emergencyRoutes.put('/:id/resolve', async (c) => {
  const { notes } = await c.req.json()
  const log = emergencyLogs.find(e => e.id === c.req.param('id'))
  if (!log) return c.json({ success: false, message: 'Emergency log not found' }, 404)
  log.status = 'resolved'
  log.resolvedAt = new Date().toISOString()
  if (notes) log.notes += ` | Resolved: ${notes}`
  return c.json({ success: true, message: 'Emergency resolved', data: log })
})

emergencyRoutes.get('/active', (c) => {
  const active = emergencyLogs.filter(e => e.status === 'active')
  return c.json({ success: true, data: active, count: active.length })
})

export default emergencyRoutes
