import { Hono } from 'hono'
import { prisma } from '../lib/prisma.js'
import { authenticate } from '../middleware/auth.js'
import type { JWTPayload } from '../middleware/auth.js'

const router = new Hono()

// POST /api/waiting-list/:listingId/join
router.post('/:listingId/join', authenticate, async (c) => {
  const payload = c.get('user') as JWTPayload
  const listingId = c.req.param('listingId')

  const listing = await prisma.listing.findUnique({ where: { id: listingId } })
  if (!listing) return c.json({ success: false, error: 'Listing not found' }, 404)
  if (listing.providerId === payload.sub) return c.json({ success: false, error: 'Cannot join waiting list for your own listing' }, 400)
  if (listing.status === 'AVAILABLE' || listing.status === 'LOW_STOCK') {
    return c.json({ success: false, error: 'Listing is currently available, no need to join waitlist' }, 400)
  }

  const existing = await prisma.waitingQueue.findUnique({
    where: { listingId_userId: { listingId, userId: payload.sub } },
  })
  if (existing) return c.json({ success: false, error: 'Already in waiting list' }, 409)

  const lastInQueue = await prisma.waitingQueue.findFirst({
    where: { listingId },
    orderBy: { position: 'desc' },
  })

  const entry = await prisma.waitingQueue.create({
    data: {
      listingId,
      userId: payload.sub,
      position: (lastInQueue?.position ?? 0) + 1,
    },
  })

  return c.json({ success: true, data: entry }, 201)
})

// DELETE /api/waiting-list/:listingId/leave
router.delete('/:listingId/leave', authenticate, async (c) => {
  const payload = c.get('user') as JWTPayload
  const listingId = c.req.param('listingId')

  const entry = await prisma.waitingQueue.findUnique({
    where: { listingId_userId: { listingId, userId: payload.sub } },
  })
  if (!entry) return c.json({ success: false, error: 'Not in waiting list' }, 404)

  await prisma.$transaction([
    prisma.waitingQueue.delete({
      where: { listingId_userId: { listingId, userId: payload.sub } },
    }),
    // Reorder positions
    prisma.waitingQueue.updateMany({
      where: { listingId, position: { gt: entry.position } },
      data: { position: { decrement: 1 } },
    }),
  ])

  return c.json({ success: true, message: 'Left waiting list' })
})

// GET /api/waiting-list/:listingId — view queue for a listing (provider only)
router.get('/:listingId', authenticate, async (c) => {
  const payload = c.get('user') as JWTPayload
  const listingId = c.req.param('listingId')

  const listing = await prisma.listing.findUnique({ where: { id: listingId } })
  if (!listing) return c.json({ success: false, error: 'Listing not found' }, 404)
  if (listing.providerId !== payload.sub) return c.json({ success: false, error: 'Forbidden' }, 403)

  const queue = await prisma.waitingQueue.findMany({
    where: { listingId },
    orderBy: { position: 'asc' },
    include: {
      user: {
        select: {
          id: true, name: true, photo: true,
          trustScore: { select: { score: true, riskLevel: true } },
        },
      },
    },
  })

  return c.json({ success: true, data: queue })
})

// GET /api/waiting-list/my/entries — user's waitlist positions
router.get('/my/entries', authenticate, async (c) => {
  const payload = c.get('user') as JWTPayload

  const entries = await prisma.waitingQueue.findMany({
    where: { userId: payload.sub },
    include: {
      listing: {
        select: {
          id: true, title: true,
          images: { take: 1 },
          _count: { select: { waitingQueues: true } },
        },
      },
    },
    orderBy: { joinedAt: 'asc' },
  })

  return c.json({ success: true, data: entries })
})

export { router as waitingListRoutes }
