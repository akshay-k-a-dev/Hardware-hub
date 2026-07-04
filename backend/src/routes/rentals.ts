import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { authenticate } from '../middleware/auth.js'
import type { JWTPayload } from '../middleware/auth.js'

const router = new Hono()

const createRequestSchema = z.object({
  listingId: z.string(),
  quantity: z.number().int().min(1).default(1),
  notes: z.string().max(1000).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
})

// POST /api/rentals — submit rental/borrow request
router.post('/', authenticate, zValidator('json', createRequestSchema), async (c) => {
  const payload = c.get('user') as JWTPayload
  const body = c.req.valid('json')

  const listing = await prisma.listing.findUnique({
    where: { id: body.listingId },
    include: { provider: { select: { id: true, isBanned: true } } },
  })

  if (!listing || listing.status === 'DELETED' || listing.status === 'HIDDEN') {
    return c.json({ success: false, error: 'Listing not available' }, 404)
  }
  if (listing.provider.isBanned) {
    return c.json({ success: false, error: 'Listing not available' }, 404)
  }
  if (listing.providerId === payload.sub) {
    return c.json({ success: false, error: 'Cannot request your own listing' }, 400)
  }
  if (listing.availableQty < body.quantity) {
    return c.json({ success: false, error: 'Insufficient availability' }, 400)
  }
  if (listing.status === 'PAUSED') {
    return c.json({ success: false, error: 'Listing is paused' }, 400)
  }

  const request = await prisma.rentalRequest.create({
    data: {
      listingId: body.listingId,
      borrowerId: payload.sub,
      quantity: body.quantity,
      notes: body.notes,
      startDate: body.startDate ? new Date(body.startDate) : undefined,
      endDate: body.endDate ? new Date(body.endDate) : undefined,
    },
    include: {
      listing: { select: { title: true, listingType: true } },
    },
  })

  // Notify provider
  await prisma.notification.create({
    data: {
      userId: listing.providerId,
      title: listing.listingType === 'RENT' ? 'New Rental Request' : 'New Borrow Request',
      description: `Someone has requested to ${listing.listingType === 'RENT' ? 'rent' : 'borrow'} your listing: ${listing.title}`,
      actionLink: `/rentals/${request.id}`,
    },
  })

  return c.json({ success: true, data: request }, 201)
})

// GET /api/rentals — my requests (as borrower)
router.get('/', authenticate, async (c) => {
  const payload = c.get('user') as JWTPayload

  const requests = await prisma.rentalRequest.findMany({
    where: { borrowerId: payload.sub },
    include: {
      listing: {
        select: {
          id: true, title: true, listingType: true, rentalPrice: true,
          images: { take: 1, orderBy: { order: 'asc' } },
          provider: { select: { id: true, name: true, photo: true } },
        },
      },
      transaction: true,
    },
    orderBy: { createdAt: 'desc' },
  })

  return c.json({ success: true, data: requests })
})

// GET /api/rentals/incoming — provider's incoming requests
router.get('/incoming', authenticate, async (c) => {
  const payload = c.get('user') as JWTPayload

  const requests = await prisma.rentalRequest.findMany({
    where: { listing: { providerId: payload.sub } },
    include: {
      listing: { select: { id: true, title: true, listingType: true } },
      borrower: {
        select: {
          id: true, name: true, photo: true,
          trustScore: { select: { score: true, riskLevel: true, lateReturns: true, completedBorrows: true } },
        },
      },
      transaction: true,
    },
    orderBy: { createdAt: 'desc' },
  })

  return c.json({ success: true, data: requests })
})

// GET /api/rentals/:id
router.get('/:id', authenticate, async (c) => {
  const payload = c.get('user') as JWTPayload
  const request = await prisma.rentalRequest.findUnique({
    where: { id: c.req.param('id') },
    include: {
      listing: { include: { images: true, provider: { select: { id: true, name: true, photo: true } } } },
      borrower: { select: { id: true, name: true, photo: true, trustScore: true } },
      transaction: { include: { disputes: true } },
    },
  })

  if (!request) return c.json({ success: false, error: 'Request not found' }, 404)

  const isParty = request.borrowerId === payload.sub || request.listing.providerId === payload.sub
  if (!isParty) return c.json({ success: false, error: 'Forbidden' }, 403)

  return c.json({ success: true, data: request })
})

// PATCH /api/rentals/:id/approve
router.patch('/:id/approve', authenticate, async (c) => {
  const payload = c.get('user') as JWTPayload
  const requestId = c.req.param('id')

  const request = await prisma.rentalRequest.findUnique({
    where: { id: requestId },
    include: { listing: true },
  })

  if (!request) return c.json({ success: false, error: 'Request not found' }, 404)
  if (request.listing.providerId !== payload.sub) return c.json({ success: false, error: 'Forbidden' }, 403)
  if (request.status !== 'PENDING') return c.json({ success: false, error: 'Request is not pending' }, 400)

  const [updatedRequest] = await prisma.$transaction([
    prisma.rentalRequest.update({
      where: { id: requestId },
      data: { status: 'APPROVED' },
    }),
    prisma.listing.update({
      where: { id: request.listingId },
      data: {
        availableQty: { decrement: request.quantity },
        reservedQty: { increment: request.quantity },
      },
    }),
    prisma.transaction.create({
      data: {
        requestId,
        status: 'SCHEDULED',
      },
    }),
    prisma.notification.create({
      data: {
        userId: request.borrowerId,
        title: 'Request Approved!',
        description: `Your request for "${request.listing.title}" has been approved.`,
        actionLink: `/rentals/${requestId}`,
      },
    }),
  ])

  return c.json({ success: true, data: updatedRequest })
})

// PATCH /api/rentals/:id/reject
router.patch('/:id/reject', authenticate, zValidator('json', z.object({ reason: z.string().optional() })), async (c) => {
  const payload = c.get('user') as JWTPayload
  const requestId = c.req.param('id')
  const { reason } = c.req.valid('json')

  const request = await prisma.rentalRequest.findUnique({
    where: { id: requestId },
    include: { listing: { select: { title: true, providerId: true } } },
  })

  if (!request) return c.json({ success: false, error: 'Request not found' }, 404)
  if (request.listing.providerId !== payload.sub) return c.json({ success: false, error: 'Forbidden' }, 403)
  if (request.status !== 'PENDING') return c.json({ success: false, error: 'Request is not pending' }, 400)

  const [updatedRequest] = await prisma.$transaction([
    prisma.rentalRequest.update({
      where: { id: requestId },
      data: { status: 'REJECTED' },
    }),
    prisma.notification.create({
      data: {
        userId: request.borrowerId,
        title: 'Request Rejected',
        description: `Your request for "${request.listing.title}" was rejected.${reason ? ` Reason: ${reason}` : ''}`,
        actionLink: `/rentals/${requestId}`,
      },
    }),
  ])

  return c.json({ success: true, data: updatedRequest })
})

// PATCH /api/rentals/:id/cancel — borrower cancels
router.patch('/:id/cancel', authenticate, async (c) => {
  const payload = c.get('user') as JWTPayload
  const requestId = c.req.param('id')

  const request = await prisma.rentalRequest.findUnique({
    where: { id: requestId },
    include: { listing: { select: { title: true, providerId: true } } },
  })

  if (!request) return c.json({ success: false, error: 'Request not found' }, 404)
  if (request.borrowerId !== payload.sub) return c.json({ success: false, error: 'Forbidden' }, 403)
  if (!['PENDING', 'APPROVED'].includes(request.status)) {
    return c.json({ success: false, error: 'Cannot cancel at this stage' }, 400)
  }

  const ops: any[] = [
    prisma.rentalRequest.update({ where: { id: requestId }, data: { status: 'CANCELLED' } }),
  ]

  if (request.status === 'APPROVED') {
    ops.push(prisma.listing.update({
      where: { id: request.listingId },
      data: { availableQty: { increment: request.quantity }, reservedQty: { decrement: request.quantity } },
    }))
  }

  await prisma.$transaction(ops)

  return c.json({ success: true, message: 'Request cancelled' })
})

export { router as rentalRoutes }
