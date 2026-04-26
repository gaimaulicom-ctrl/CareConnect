import { Hono } from 'hono'
import { reviews, caretakers, doctors } from '../utils/db'
import { generateId } from '../utils/jwt'

const reviewRoutes = new Hono()

reviewRoutes.get('/', (c) => {
  const targetId = c.req.query('targetId')
  const targetType = c.req.query('targetType')
  const moderated = c.req.query('moderated')
  let filtered = [...reviews]
  if (targetId) filtered = filtered.filter(r => r.targetId === targetId)
  if (targetType) filtered = filtered.filter(r => r.targetType === targetType)
  if (moderated !== undefined) filtered = filtered.filter(r => r.isModerated === (moderated === 'true'))
  filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return c.json({ success: true, data: filtered })
})

reviewRoutes.post('/', async (c) => {
  const body = await c.req.json()
  const { reviewerId, reviewerName, targetId, targetType, rating, comment } = body

  if (!reviewerId || !targetId || !targetType || !rating) {
    return c.json({ success: false, message: 'reviewerId, targetId, targetType, rating required' }, 400)
  }
  if (rating < 1 || rating > 5) return c.json({ success: false, message: 'Rating must be 1-5' }, 400)

  // Prevent duplicate review
  const existing = reviews.find(r => r.reviewerId === reviewerId && r.targetId === targetId)
  if (existing) return c.json({ success: false, message: 'You have already reviewed this person' }, 409)

  const newReview = {
    id: generateId('r'), reviewerId, reviewerName: reviewerName || 'Anonymous',
    targetId, targetType: targetType as any,
    rating: parseInt(rating), comment: comment || '',
    isModerated: true, createdAt: new Date().toISOString()
  }
  reviews.push(newReview)

  // Recalculate avg rating
  const targetReviews = reviews.filter(r => r.targetId === targetId && r.isModerated)
  const avgRating = parseFloat((targetReviews.reduce((s, r) => s + r.rating, 0) / targetReviews.length).toFixed(1))

  if (targetType === 'caretaker') {
    const ct = caretakers.find(c => c.id === targetId)
    if (ct) { ct.rating = avgRating; ct.totalReviews = targetReviews.length }
  } else if (targetType === 'doctor') {
    const doc = doctors.find(d => d.id === targetId)
    if (doc) { doc.rating = avgRating; doc.totalReviews = targetReviews.length }
  }

  return c.json({ success: true, message: 'Review submitted', data: newReview }, 201)
})

reviewRoutes.put('/:id/moderate', async (c) => {
  const { isModerated } = await c.req.json()
  const review = reviews.find(r => r.id === c.req.param('id'))
  if (!review) return c.json({ success: false, message: 'Review not found' }, 404)
  review.isModerated = isModerated
  return c.json({ success: true, message: `Review ${isModerated ? 'approved' : 'rejected'}`, data: review })
})

reviewRoutes.delete('/:id', (c) => {
  const idx = reviews.findIndex(r => r.id === c.req.param('id'))
  if (idx === -1) return c.json({ success: false, message: 'Review not found' }, 404)
  reviews.splice(idx, 1)
  return c.json({ success: true, message: 'Review deleted' })
})

export default reviewRoutes
