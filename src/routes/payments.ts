import { Hono } from 'hono'
import { payments, bookings, notifications } from '../utils/db'
import { generateId } from '../utils/jwt'

const paymentRoutes = new Hono()

paymentRoutes.get('/', (c) => {
  const userId = c.req.query('userId')
  const status = c.req.query('status')
  let filtered = [...payments]
  if (userId) filtered = filtered.filter(p => p.userId === userId)
  if (status) filtered = filtered.filter(p => p.status === status)
  filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return c.json({ success: true, data: filtered })
})

// POST /api/payments/create-order (Razorpay integration)
paymentRoutes.post('/create-order', async (c) => {
  const { amount, currency, bookingId, userId, plan, description } = await c.req.json()

  if (!amount || !userId) return c.json({ success: false, message: 'amount and userId required' }, 400)

  // Simulate Razorpay order creation
  const orderId = `order_${generateId('')}`
  const newPayment = {
    id: generateId('pay'), bookingId, userId,
    amount: parseFloat(amount), currency: currency || 'INR',
    method: 'upi' as const, status: 'pending' as const,
    razorpayOrderId: orderId, plan: plan || undefined,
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
      amount: newPayment.amount,
      currency: newPayment.currency,
      key: 'rzp_test_CareConnect2024', // Demo Razorpay key
      description: newPayment.description
    }
  })
})

// POST /api/payments/verify (Razorpay webhook)
paymentRoutes.post('/verify', async (c) => {
  const { paymentId, razorpayPaymentId, razorpaySignature, method } = await c.req.json()

  const payment = payments.find(p => p.id === paymentId)
  if (!payment) return c.json({ success: false, message: 'Payment not found' }, 404)

  // In production: verify HMAC signature from Razorpay
  payment.status = 'completed'
  payment.razorpayPaymentId = razorpayPaymentId || `pay_${generateId('')}`
  payment.method = method || 'upi'

  // Mark booking as paid
  if (payment.bookingId) {
    const booking = bookings.find(b => b.id === payment.bookingId)
    if (booking) { booking.isPaid = true; booking.paymentId = payment.razorpayPaymentId }
  }

  notifications.push({
    id: generateId('n'), userId: payment.userId,
    title: 'Payment Successful',
    message: `Payment of ₹${payment.amount} confirmed via ${payment.method?.toUpperCase()}`,
    type: 'payment', isRead: false, createdAt: new Date().toISOString()
  })

  return c.json({ success: true, message: 'Payment verified successfully', data: payment })
})

paymentRoutes.get('/stats/revenue', (c) => {
  const completed = payments.filter(p => p.status === 'completed')
  const monthly: Record<string, number> = {}
  completed.forEach(p => {
    const month = p.createdAt.substring(0, 7)
    monthly[month] = (monthly[month] || 0) + p.amount
  })

  return c.json({
    success: true,
    data: {
      total: completed.reduce((s, p) => s + p.amount, 0),
      count: completed.length,
      monthly,
      byMethod: {
        upi: completed.filter(p => p.method === 'upi').reduce((s, p) => s + p.amount, 0),
        card: completed.filter(p => p.method === 'card').reduce((s, p) => s + p.amount, 0),
        wallet: completed.filter(p => p.method === 'wallet').reduce((s, p) => s + p.amount, 0)
      },
      plans: {
        basic: payments.filter(p => p.plan === 'basic').length,
        premium: payments.filter(p => p.plan === 'premium').length,
        emergency: payments.filter(p => p.plan === 'emergency').length
      }
    }
  })
})

export default paymentRoutes
