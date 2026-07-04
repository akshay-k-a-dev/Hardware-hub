import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { authenticate } from '../middleware/auth.js'
import type { JWTPayload } from '../middleware/auth.js'

const router = new Hono()

const updateProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  bio: z.string().max(500).optional(),
  location: z.string().max(100).optional(),
  photo: z.string().url().optional(),
})

// GET /api/users/:id — public profile
router.get('/:id', async (c) => {
  const userId = c.req.param('id')

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      photo: true,
      bio: true,
      location: true,
      isVerified: true,
      createdAt: true,
      trustScore: {
        select: {
          score: true,
          totalBorrows: true,
          onTimeReturns: true,
          lateReturns: true,
          completedRentals: true,
          completedLending: true,
          completedBorrows: true,
          disputesLost: true,
          riskLevel: true,
        },
      },
      _count: {
        select: { listings: true },
      },
    },
  })

  if (!user || user.trustScore === null) {
    return c.json({ success: false, error: 'User not found' }, 404)
  }

  const returnReliability = user.trustScore.totalBorrows === 0
    ? null
    : Math.round((user.trustScore.onTimeReturns / user.trustScore.totalBorrows) * 100)

  return c.json({
    success: true,
    data: { ...user, returnReliability },
  })
})

// PATCH /api/users/me — update own profile
router.patch('/me', authenticate, zValidator('json', updateProfileSchema), async (c) => {
  const payload = c.get('user') as JWTPayload
  const body = c.req.valid('json')

  const user = await prisma.user.update({
    where: { id: payload.sub },
    data: body,
    select: {
      id: true, name: true, email: true, photo: true, bio: true, location: true,
    },
  })

  return c.json({ success: true, data: user })
})

// POST /api/users/apply-provider
router.post('/apply-provider', authenticate, async (c) => {
  const payload = c.get('user') as JWTPayload

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { providerStatus: true }
  })

  if (!user) {
    return c.json({ success: false, error: 'User not found' }, 404)
  }

  if (user.providerStatus === 'PENDING') {
    return c.json({ success: false, error: 'Application already pending' }, 400)
  }

  if (user.providerStatus === 'APPROVED') {
    return c.json({ success: false, error: 'Already approved as a provider' }, 400)
  }

  const updatedUser = await prisma.user.update({
    where: { id: payload.sub },
    data: {
      providerStatus: 'PENDING',
      isProvider: false,
    },
    select: {
      id: true,
      providerStatus: true,
      isProvider: true,
    }
  })

  return c.json({ success: true, data: updatedUser })
})

export { router as userRoutes }
