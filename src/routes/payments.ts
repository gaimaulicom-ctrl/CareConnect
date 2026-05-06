import { Hono } from 'hono'
import { payments, bookings, notifications, packagePlans, COMMISSION_RATE, calcCommission } from '../utils/db'
import { generateId } from '../utils/jwt'

const paymentRoutes = new Hono()

// ─── GET /api/payments ──────────────────────────────────────────────────────
paymentRoutes.get('/', (c) => {
  const userId = c.req.query('userId')
  const status = c.req.query('status')
  let filtered = [...payments]
  if (userId) filtered = filtered.filter(p => p.userId === userId)
  if (status) filtered = filtered.filter(p => p.status === status)
  filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  const enriched = filtered.map(p => ({
    ...p,
    breakdown: {
      totalCharged: p.amount,
      platformCommission: p.commissionAmount,
      caretakerEarnings: p.caretakerEarnings,
      commissionPercent: p.bookingId ? '10%' : 'N/A (plan subscription)'
    }
  }))

  return c.json({ success: true, data: enriched })
})

// ─── GET /api/payments/plans ────────────────────────────────────────────────
paymentRoutes.get('/plans', (c) => {
  return c.json({ success: true, data: packagePlans.filter(p => p.isActive) })
})

// ─── POST /api/payments/create-order ───────────────────────────────────────
paymentRoutes.post('/create-order', async (c) => {
  const { amount, currency, bookingId, userId, plan, description } = await c.req.json()

  if (!amount || !userId) {
    return c.json({ success: false, message: 'amount and userId are required' }, 400)
  }

  const gross = parseFloat(amount)
  let commissionAmount = 0
  let caretakerEarnings = 0

  // Apply 10% commission only for caretaker bookings, not plan subscriptions
  if (bookingId) {
    const comm = calcCommission(gross)
    commissionAmount = comm.commissionAmount
    caretakerEarnings = comm.caretakerEarnings
  }

  const orderId = `order_${generateId('')}`
  const newPayment = {
    id: generateId('pay'),
    bookingId,
    userId,
    amount: gross,
    commissionAmount,
    caretakerEarnings,
    currency: currency || 'INR',
    method: 'upi' as const,
    status: 'pending' as const,
    razorpayOrderId: orderId,
    plan: plan || undefined,
    description: description || 'CareConnect Service Payment',
    createdAt: new Date().toISOString()
  }

  payments.push(newPayment)

  return c.json({
    success: true,
    message: 'Payment order created',
    data: {
      paymentId: newPayment.id,
      orderId,
      amount: gross,
      currency: newPayment.currency,
      key: 'rzp_test_CareConnect2024',
      description: newPayment.description,
      breakdown: {
        totalCharged: gross,
        platformCommission: commissionAmount,
        caretakerEarnings,
        commissionPercent: bookingId ? '10%' : 'N/A'
      }
    }
  }, 201)
})

// ─── POST /api/payments/verify ──────────────────────────────────────────────
paymentRoutes.post('/verify', async (c) => {
  const { paymentId, razorpayPaymentId, method } = await c.req.json()

  const payment = payments.find(p => p.id === paymentId)
  if (!payment) return c.json({ success: false, message: 'Payment not found' }, 404)

  payment.status = 'completed'
  payment.razorpayPaymentId = razorpayPaymentId || `pay_${generateId('')}`
  payment.method = method || 'upi'

  if (payment.bookingId) {
    const booking = bookings.find(b => b.id === payment.bookingId)
    if (booking) {
      booking.isPaid = true
      booking.paymentId = payment.razorpayPaymentId
    }
  }

  notifications.push({
    id: generateId('n'),
    userId: payment.userId,
    title: 'Payment Successful',
    message: `Payment of ₹${payment.amount.toLocaleString('en-IN')} confirmed via ${(payment.method || 'UPI').toUpperCase()}. Platform fee: ₹${payment.commissionAmount.toLocaleString('en-IN')}`,
    type: 'payment',
    isRead: false,
    createdAt: new Date().toISOString()
  })

  return c.json({
    success: true,
    message: 'Payment verified successfully',
    data: {
      ...payment,
      breakdown: {
        totalCharged: payment.amount,
        platformCommission: payment.commissionAmount,
        caretakerEarnings: payment.caretakerEarnings,
        commissionPercent: payment.bookingId ? '10%' : 'N/A'
      }
    }
  })
})

// ─── GET /api/payments/stats/revenue ───────────────────────────────────────
paymentRoutes.get('/stats/revenue', (c) => {
  const completed = payments.filter(p => p.status === 'completed')
  const bookingPayments = completed.filter(p => p.bookingId)
  const subscriptionPayments = completed.filter(p => !p.bookingId && p.plan)

  const monthly: Record<string, { gross: number; commission: number; caretakerEarnings: number }> = {}
  completed.forEach(p => {
    const month = p.createdAt.substring(0, 7)
    if (!monthly[month]) monthly[month] = { gross: 0, commission: 0, caretakerEarnings: 0 }
    monthly[month].gross += p.amount
    monthly[month].commission += p.commissionAmount
    monthly[month].caretakerEarnings += p.caretakerEarnings
  })

  const totalRevenue = completed.reduce((s, p) => s + p.amount, 0)
  const totalCommission = completed.reduce((s, p) => s + p.commissionAmount, 0)
  const totalCaretakerEarnings = bookingPayments.reduce((s, p) => s + p.caretakerEarnings, 0)

  return c.json({
    success: true,
    data: {
      commissionRate: COMMISSION_RATE,
      commissionPercent: '10%',
      revenue: {
        total: totalRevenue,
        platformCommission: totalCommission,
        caretakerEarnings: totalCaretakerEarnings,
        subscriptionRevenue: subscriptionPayments.reduce((s, p) => s + p.amount, 0)
      },
      monthly,
      byMethod: {
        upi: completed.filter(p => p.method === 'upi').reduce((s, p) => s + p.amount, 0),
        card: completed.filter(p => p.method === 'card').reduce((s, p) => s + p.amount, 0),
        wallet: completed.filter(p => p.method === 'wallet').reduce((s, p) => s + p.amount, 0),
        netbanking: completed.filter(p => p.method === 'netbanking').reduce((s, p) => s + p.amount, 0)
      },
      plans: {
        basic: payments.filter(p => p.plan === 'basic').length,
        premium: payments.filter(p => p.plan === 'premium').length,
        emergency: payments.filter(p => p.plan === 'emergency').length
      },
      transactions: {
        total: completed.length,
        bookings: bookingPayments.length,
        subscriptions: subscriptionPayments.length
      }
    }
  })
})

// ─── GET /api/payments/user/:id/summary ────────────────────────────────────
paymentRoutes.get('/user/:id/summary', (c) => {
  const userId = c.req.param('id')
  const userPayments = payments.filter(p => p.userId === userId && p.status === 'completed')
  return c.json({
    success: true,
    data: {
      userId,
      totalSpent: userPayments.reduce((s, p) => s + p.amount, 0),
      totalTransactions: userPayments.length,
      subscriptions: userPayments.filter(p => p.plan).map(p => ({
        plan: p.plan, amount: p.amount, date: p.createdAt
      })),
      recentPayments: userPayments.slice(0, 5).map(p => ({
        id: p.id,
        amount: p.amount,
        commissionAmount: p.commissionAmount,
        caretakerEarnings: p.caretakerEarnings,
        method: p.method,
        description: p.description,
        date: p.createdAt,
        breakdown: {
          totalCharged: p.amount,
          platformFee: p.commissionAmount,
          caretakerPayout: p.caretakerEarnings
        }
      }))
    }
  })
})

export default paymentRoutes
