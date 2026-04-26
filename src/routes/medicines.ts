import { Hono } from 'hono'
import { medicines, notifications, patients } from '../utils/db'
import { generateId } from '../utils/jwt'

const medicineRoutes = new Hono()

medicineRoutes.get('/', (c) => {
  const patientId = c.req.query('patientId')
  const active = c.req.query('active')
  let filtered = [...medicines]
  if (patientId) filtered = filtered.filter(m => m.patientId === patientId)
  if (active !== undefined) filtered = filtered.filter(m => m.isActive === (active === 'true'))
  return c.json({ success: true, data: filtered })
})

medicineRoutes.post('/', async (c) => {
  const body = await c.req.json()
  const { patientId, name, dosage, frequency, times, startDate, endDate, prescribedBy } = body

  if (!patientId || !name || !dosage || !frequency || !times) {
    return c.json({ success: false, message: 'Missing required fields' }, 400)
  }

  const newMed = {
    id: generateId('m'), patientId, name, dosage,
    frequency, times, startDate: startDate || new Date().toISOString().split('T')[0],
    endDate: endDate || '', prescribedBy: prescribedBy || '',
    isActive: true, createdAt: new Date().toISOString()
  }

  medicines.push(newMed)

  const pt = patients.find(p => p.id === patientId)
  if (pt?.assignedCaretakerId) {
    notifications.push({
      id: generateId('n'), userId: pt.assignedCaretakerId,
      title: 'New Medicine Added',
      message: `${name} - ${dosage} prescribed for ${pt.name}`,
      type: 'medicine', isRead: false, createdAt: new Date().toISOString()
    })
  }

  return c.json({ success: true, message: 'Medicine added', data: newMed }, 201)
})

medicineRoutes.get('/reminders/:patientId', (c) => {
  const patientId = c.req.param('patientId')
  const now = new Date()
  const currentHour = now.getHours()
  const currentMin = now.getMinutes()

  const activeMeds = medicines.filter(m => m.patientId === patientId && m.isActive)
  const upcoming = activeMeds.flatMap(m =>
    m.times.map(time => {
      const [h, min] = time.split(':').map(Number)
      const diffMins = (h * 60 + min) - (currentHour * 60 + currentMin)
      return { ...m, scheduledTime: time, dueInMinutes: diffMins }
    })
  ).filter(r => r.dueInMinutes >= 0 && r.dueInMinutes <= 60)
   .sort((a, b) => a.dueInMinutes - b.dueInMinutes)

  return c.json({ success: true, data: upcoming, count: upcoming.length })
})

medicineRoutes.put('/:id', async (c) => {
  const body = await c.req.json()
  const med = medicines.find(m => m.id === c.req.param('id'))
  if (!med) return c.json({ success: false, message: 'Medicine not found' }, 404)
  Object.assign(med, body)
  return c.json({ success: true, message: 'Medicine updated', data: med })
})

medicineRoutes.delete('/:id', (c) => {
  const med = medicines.find(m => m.id === c.req.param('id'))
  if (!med) return c.json({ success: false, message: 'Medicine not found' }, 404)
  med.isActive = false
  return c.json({ success: true, message: 'Medicine deactivated' })
})

export default medicineRoutes
