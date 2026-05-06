import { Hono } from 'hono'
import { users, bookings, healthLogs, medicines, notifications, patients, caretakers, doctors, emergencyLogs, payments } from '../utils/db'

const dashboardRoutes = new Hono()

// Generic dashboard – routes by userId query param
dashboardRoutes.get('/', (c) => {
  const userId = c.req.query('userId')
  if (!userId) return c.json({ success: false, message: 'userId required' }, 400)
  const user = users.find(u => u.id === userId)
  if (!user) return c.json({ success: false, message: 'User not found' }, 404)
  if (user.role === 'family_member') return dashFamilyData(c, userId)
  if (user.role === 'doctor') return dashDoctorData(c, userId)
  if (user.role === 'caretaker') return dashCaretakerData(c, userId)
  if (user.role === 'patient') return dashPatientData(c, userId)
  return c.json({ success: false, message: 'No dashboard for role' }, 400)
})

function dashFamilyData(c: any, userId: string) {
  const myBookings = bookings.filter(b => b.familyMemberId === userId)
  const myPatients = patients.filter(p => p.userId === userId)
  const unreadNotifs = notifications.filter(n => n.userId === userId && !n.isRead).length
  const latestHealth = myPatients.map(p => {
    const logs = healthLogs.filter(h => h.patientId === p.id).sort((a, b) => b.date.localeCompare(a.date))
    return { patient: p, latestLog: logs[0] || null }
  })
  return c.json({
    success: true,
    data: {
      summary: {
        activeBookings: myBookings.filter(b => b.status === 'ongoing').length,
        pendingBookings: myBookings.filter(b => b.status === 'pending').length,
        totalSpent: myBookings.filter(b => b.isPaid).reduce((s: number, b: any) => s + b.totalAmount, 0),
        unreadNotifications: unreadNotifs
      },
      patients: latestHealth,
      recentBookings: myBookings.slice(-3).map(b => {
        const ct = caretakers.find(c => c.id === b.caretakerId)
        const pt = patients.find(p => p.id === b.patientId)
        return { ...b, caretakerName: ct?.name, patientName: pt?.name }
      }),
      notifications: notifications.filter(n => n.userId === userId && !n.isRead).slice(0, 5)
    }
  })
}

function dashDoctorData(c: any, userId: string) {
  const myPatients = patients.filter(p => p.assignedDoctorId === userId)
  const recentLogs = healthLogs.filter(h => myPatients.some(p => p.id === h.patientId)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10)
  const alerts = recentLogs.filter(l => {
    const sys = parseInt(l.bp.split('/')[0])
    return l.sugar > 180 || l.sugar < 70 || sys > 140 || (l.oxygenSaturation ?? 100) < 95
  })
  return c.json({
    success: true,
    data: {
      summary: { totalPatients: myPatients.length, healthAlerts: alerts.length, consultationsToday: 3, pendingReports: 2 },
      patients: myPatients.map(p => {
        const logs = healthLogs.filter(h => h.patientId === p.id).sort((a, b) => b.date.localeCompare(a.date))
        return { ...p, latestVitals: logs[0] || null }
      }),
      recentHealthLogs: recentLogs, alerts
    }
  })
}

function dashCaretakerData(c: any, userId: string) {
  const myBookings = bookings.filter(b => b.caretakerId === userId)
  const todayStr = new Date().toISOString().split('T')[0]
  const todayBookings = myBookings.filter(b => b.startDate <= todayStr && b.endDate >= todayStr && b.status === 'ongoing')
  const myPatients = patients.filter(p => p.assignedCaretakerId === userId)
  const earnings = myBookings.filter(b => b.isPaid).reduce((s, b) => s + b.caretakerEarnings, 0)
  const medReminders = myPatients.flatMap(p =>
    medicines.filter(m => m.patientId === p.id && m.isActive).map(m => ({ ...m, patientName: p.name }))
  )
  return c.json({
    success: true,
    data: {
      summary: {
        todayShifts: todayBookings.length,
        pendingRequests: myBookings.filter(b => b.status === 'pending').length,
        completedJobs: myBookings.filter(b => b.status === 'completed').length,
        totalEarnings: earnings
      },
      todaySchedule: todayBookings.map(b => { const pt = patients.find(p => p.id === b.patientId); return { ...b, patientName: pt?.name, patientAge: pt?.age } }),
      pendingBookings: myBookings.filter(b => b.status === 'pending').map(b => { const pt = patients.find(p => p.id === b.patientId); return { ...b, patientName: pt?.name } }),
      medicineReminders: medReminders,
      notifications: notifications.filter(n => n.userId === userId && !n.isRead).slice(0, 5)
    }
  })
}

function dashPatientData(c: any, userId: string) {
  const pt = patients.find(p => p.userId === userId)
  if (!pt) return c.json({ success: false, message: 'Patient not found' }, 404)
  const myLogs = healthLogs.filter(h => h.patientId === pt.id).sort((a, b) => b.date.localeCompare(a.date))
  const myMeds = medicines.filter(m => m.patientId === pt.id && m.isActive)
  const myDoc = doctors.find(d => d.id === pt.assignedDoctorId)
  const myCT = caretakers.find(ct => ct.id === pt.assignedCaretakerId)
  return c.json({
    success: true,
    data: {
      patient: pt, latestVitals: myLogs[0] || null, medicines: myMeds,
      doctor: myDoc ? { id: myDoc.id, name: myDoc.name, specialization: myDoc.specialization, phone: myDoc.phone } : null,
      caretaker: myCT ? { id: myCT.id, name: myCT.name, phone: myCT.phone, rating: myCT.rating } : null,
      recentLogs: myLogs.slice(0, 7)
    }
  })
}

// Family Member Dashboard
dashboardRoutes.get('/family/:userId', (c) => {
  return dashFamilyData(c, c.req.param('userId'))
})

// Doctor Dashboard
dashboardRoutes.get('/doctor/:userId', (c) => {
  return dashDoctorData(c, c.req.param('userId'))
})

// Caretaker Dashboard
dashboardRoutes.get('/caretaker/:userId', (c) => {
  return dashCaretakerData(c, c.req.param('userId'))
})

// Patient Dashboard
dashboardRoutes.get('/patient/:userId', (c) => {
  return dashPatientData(c, c.req.param('userId'))
})

export default dashboardRoutes
