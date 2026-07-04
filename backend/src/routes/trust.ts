import { Hono } from 'hono'
import { prisma } from '../lib/prisma.js'
import { authenticate } from '../middleware/auth.js'
import type { JWTPayload } from '../middleware/auth.js'

const router = new Hono()

// GET /api/trust/me
router.get('/me', authenticate, async (c) => {
  const payload = c.get('user') as JWTPayload

  const trustScore = await prisma.trustScore.findUnique({
    where: { userId: payload.sub },
  })

  if (!trustScore) return c.json({ success: false, error: 'Trust score not found' }, 404)

  const returnReliability = trustScore.totalBorrows === 0
    ? null
    : Math.round((trustScore.onTimeReturns / trustScore.totalBorrows) * 100)

  const events = await prisma.trustEvent.findMany({
    where: { userId: payload.sub },
    orderBy: { createdAt: 'desc' },
    take: 20,
  })

  return c.json({ success: true, data: { ...trustScore, returnReliability, events } })
})

// GET /api/trust/user/:id — public trust info
router.get('/user/:id', async (c) => {
  const userId = c.req.param('id')

  const trustScore = await prisma.trustScore.findUnique({
    where: { userId },
    select: {
      score: true,
      riskLevel: true,
      totalBorrows: true,
      onTimeReturns: true,
      lateReturns: true,
      completedRentals: true,
      completedLending: true,
      completedBorrows: true,
    },
  })

  if (!trustScore) return c.json({ success: false, error: 'User not found' }, 404)

  const returnReliability = trustScore.totalBorrows === 0
    ? null
    : Math.round((trustScore.onTimeReturns / trustScore.totalBorrows) * 100)

  return c.json({ success: true, data: { ...trustScore, returnReliability } })
})

export { router as trustRoutes }
