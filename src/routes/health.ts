import { Hono } from 'hono'
import { healthLogs, patients, notifications } from '../utils/db'
import { generateId } from '../utils/jwt'

const healthRoutes = new Hono()

healthRoutes.get('/', (c) => {
  const patientId = c.req.query('patientId')
  const from = c.req.query('from')
  const to = c.req.query('to')
  const limit = parseInt(c.req.query('limit') || '30')

  let filtered = [...healthLogs]
  if (patientId) filtered = filtered.filter(h => h.patientId === patientId)
  if (from) filtered = filtered.filter(h => h.date >= from)
  if (to) filtered = filtered.filter(h => h.date <= to)
  filtered.sort((a, b) => b.date.localeCompare(a.date))

  return c.json({ success: true, data: filtered.slice(0, limit), total: filtered.length })
})

healthRoutes.post('/', async (c) => {
  const body = await c.req.json()
  const { patientId, caretakerId, bp, sugar, pulse, temperature, weight, oxygenSaturation, notes } = body

  if (!patientId || !bp || !sugar || !pulse) {
    return c.json({ success: false, message: 'patientId, bp, sugar, pulse are required' }, 400)
  }

  // Alert check - abnormal vitals
  const alerts: string[] = []
  const bpParts = bp.split('/')
  if (bpParts.length === 2) {
    const sys = parseInt(bpParts[0])
    const dia = parseInt(bpParts[1])
    if (sys > 140 || dia > 90) alerts.push('High BP detected')
    if (sys < 90 || dia < 60) alerts.push('Low BP detected')
  }
  if (sugar > 180) alerts.push('High blood sugar')
  if (sugar < 70) alerts.push('Low blood sugar - CRITICAL')
  if (pulse > 100) alerts.push('High pulse rate')
  if (pulse < 50) alerts.push('Low pulse rate')
  if (oxygenSaturation && oxygenSaturation < 95) alerts.push('Low oxygen saturation - CRITICAL')

  const newLog = {
    id: generateId('h'), patientId,
    caretakerId: caretakerId || undefined,
    bp, sugar: parseFloat(sugar), pulse: parseInt(pulse),
    temperature: temperature ? parseFloat(temperature) : undefined,
    weight: weight ? parseFloat(weight) : undefined,
    oxygenSaturation: oxygenSaturation ? parseFloat(oxygenSaturation) : undefined,
    notes: notes || '',
    date: new Date().toISOString().split('T')[0],
    createdAt: new Date().toISOString()
  }

  healthLogs.push(newLog)

  // Alert notifications for abnormal vitals
  if (alerts.length > 0) {
    const pt = patients.find(p => p.id === patientId)
    notifications.push({
      id: generateId('n'), userId: pt?.userId || patientId,
      title: 'Health Alert',
      message: `Abnormal vitals for ${pt?.name}: ${alerts.join(', ')}`,
      type: 'health', isRead: false, createdAt: new Date().toISOString()
    })
  }

  return c.json({ success: true, message: 'Health log recorded', data: newLog, alerts }, 201)
})

healthRoutes.get('/trends/:patientId', (c) => {
  const patientId = c.req.param('patientId')
  const logs = healthLogs.filter(h => h.patientId === patientId)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-14)

  const trends = {
    labels: logs.map(l => l.date),
    bp_systolic: logs.map(l => parseInt(l.bp.split('/')[0]) || 0),
    bp_diastolic: logs.map(l => parseInt(l.bp.split('/')[1]) || 0),
    sugar: logs.map(l => l.sugar),
    pulse: logs.map(l => l.pulse),
    oxygenSaturation: logs.map(l => l.oxygenSaturation || null)
  }

  // Simple trend prediction (last 3 average vs current)
  const recent = logs.slice(-3)
  const older = logs.slice(-7, -3)
  const avgSugarRecent = recent.reduce((s, l) => s + l.sugar, 0) / (recent.length || 1)
  const avgSugarOlder = older.reduce((s, l) => s + l.sugar, 0) / (older.length || 1)

  const prediction = {
    sugarTrend: avgSugarRecent > avgSugarOlder + 10 ? 'rising' : avgSugarRecent < avgSugarOlder - 10 ? 'falling' : 'stable',
    recommendation: avgSugarRecent > 160 ? 'Consult doctor. Consider dietary changes.' : 'Vitals within acceptable range.'
  }

  return c.json({ success: true, data: { trends, prediction, totalLogs: logs.length } })
})

healthRoutes.get('/summary/:patientId', (c) => {
  const patientId = c.req.param('patientId')
  const logs = healthLogs.filter(h => h.patientId === patientId)
  if (logs.length === 0) return c.json({ success: true, data: null })

  const latest = logs.sort((a, b) => b.date.localeCompare(a.date))[0]
  const avg = {
    sugar: Math.round(logs.reduce((s, l) => s + l.sugar, 0) / logs.length),
    pulse: Math.round(logs.reduce((s, l) => s + l.pulse, 0) / logs.length)
  }

  return c.json({
    success: true,
    data: { latest, average: avg, totalLogs: logs.length, lastUpdated: latest.date }
  })
})

export default healthRoutes
