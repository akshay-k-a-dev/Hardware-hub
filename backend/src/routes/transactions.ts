import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { authenticate } from '../middleware/auth.js'
import type { JWTPayload } from '../middleware/auth.js'
import { TrustEventType } from '@prisma/client'
import { notifyWaitlistUser } from '../lib/notifications.js'

const router = new Hono()

// GET /api/transactions — my active transactions
router.get('/', authenticate, async (c) => {
  const payload = c.get('user') as JWTPayload

  const transactions = await prisma.transaction.findMany({
    where: {
      request: {
        OR: [
          { borrowerId: payload.sub },
          { listing: { providerId: payload.sub } },
        ],
      },
    },
    include: {
      request: {
        include: {
          listing: {
            select: {
              id: true, title: true, listingType: true,
              images: { take: 1 },
              provider: { select: { id: true, name: true, photo: true } },
            },
          },
          borrower: { select: { id: true, name: true, photo: true } },
        },
      },
      disputes: { select: { id: true, status: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  return c.json({ success: true, data: transactions })
})

// GET /api/transactions/:id
router.get('/:id', authenticate, async (c) => {
  const payload = c.get('user') as JWTPayload
  const tx = await prisma.transaction.findUnique({
    where: { id: c.req.param('id') },
    include: {
      request: {
        include: {
          listing: { include: { images: true, provider: { select: { id: true, name: true, photo: true } } } },
          borrower: { select: { id: true, name: true, photo: true } },
        },
      },
      disputes: true,
    },
  })

  if (!tx) return c.json({ success: false, error: 'Transaction not found' }, 404)
  const isParty = tx.request.borrowerId === payload.sub || tx.request.listing.providerId === payload.sub
  if (!isParty) return c.json({ success: false, error: 'Forbidden' }, 403)

  return c.json({ success: true, data: tx })
})

// PATCH /api/transactions/:id/activate — provider marks as picked up
router.patch('/:id/activate', authenticate, async (c) => {
  const payload = c.get('user') as JWTPayload
  const tx = await prisma.transaction.findUnique({
    where: { id: c.req.param('id') },
    include: { request: { include: { listing: true } } },
  })

  if (!tx) return c.json({ success: false, error: 'Transaction not found' }, 404)
  if (tx.request.listing.providerId !== payload.sub) return c.json({ success: false, error: 'Forbidden' }, 403)
  if (tx.status !== 'SCHEDULED') return c.json({ success: false, error: 'Transaction not in SCHEDULED state' }, 400)

  const updated = await prisma.transaction.update({
    where: { id: tx.id },
    data: { status: 'ACTIVE', pickupDate: new Date() },
  })

  return c.json({ success: true, data: updated })
})

// PATCH /api/transactions/:id/return-request — borrower requests return
router.patch('/:id/return-request', authenticate, async (c) => {
  const payload = c.get('user') as JWTPayload
  const tx = await prisma.transaction.findUnique({
    where: { id: c.req.param('id') },
    include: { request: { include: { listing: true } } },
  })

  if (!tx) return c.json({ success: false, error: 'Transaction not found' }, 404)
  if (tx.request.borrowerId !== payload.sub) return c.json({ success: false, error: 'Forbidden' }, 403)
  if (!['ACTIVE', 'OVERDUE'].includes(tx.status)) return c.json({ success: false, error: 'Transaction not active' }, 400)

  const updated = await prisma.transaction.update({
    where: { id: tx.id },
    data: { status: 'RETURNED', returnedAt: new Date() },
  })

  await prisma.notification.create({
    data: {
      userId: tx.request.listing.providerId,
      title: 'Return Initiated',
      description: `The borrower has initiated a return for "${tx.request.listing.title}". Please confirm.`,
      actionLink: `/transactions/${tx.id}`,
    },
  })

  return c.json({ success: true, data: updated })
})

// PATCH /api/transactions/:id/complete — provider confirms return
router.patch('/:id/complete', authenticate, async (c) => {
  const payload = c.get('user') as JWTPayload
  const tx = await prisma.transaction.findUnique({
    where: { id: c.req.param('id') },
    include: { request: { include: { listing: true } } },
  })

  if (!tx) return c.json({ success: false, error: 'Transaction not found' }, 404)
  if (tx.request.listing.providerId !== payload.sub) return c.json({ success: false, error: 'Forbidden' }, 403)
  if (tx.status !== 'RETURNED') return c.json({ success: false, error: 'Return not initiated by borrower' }, 400)

  const isLate = tx.returnDueDate && new Date() > tx.returnDueDate

  await prisma.$transaction([
    prisma.transaction.update({
      where: { id: tx.id },
      data: { status: 'COMPLETED', completedAt: new Date() },
    }),
    // Restore inventory
    prisma.listing.update({
      where: { id: tx.request.listingId },
      data: {
        availableQty: { increment: tx.request.quantity },
        reservedQty: { decrement: tx.request.quantity },
      },
    }),
    // Trust events
    prisma.trustEvent.create({
      data: {
        userId: tx.request.borrowerId,
        eventType: tx.request.listing.listingType === 'RENT'
          ? TrustEventType.COMPLETED_RENTAL
          : TrustEventType.COMPLETED_LENDING,
        delta: 25,
        description: `Completed ${tx.request.listing.listingType === 'RENT' ? 'rental' : 'borrow'} of "${tx.request.listing.title}"`,
      },
    }),
    // Update trust score
    prisma.trustScore.update({
      where: { userId: tx.request.borrowerId },
      data: {
        score: { increment: isLate ? 25 - 15 : 25 },
        totalBorrows: { increment: 1 },
        onTimeReturns: isLate ? undefined : { increment: 1 },
        lateReturns: isLate ? { increment: 1 } : undefined,
        completedBorrows: { increment: 1 },
      },
    }),
    ...(isLate ? [prisma.trustEvent.create({
      data: {
        userId: tx.request.borrowerId,
        eventType: TrustEventType.LATE_RETURN,
        delta: -15,
        description: `Late return for "${tx.request.listing.title}"`,
      },
    })] : []),
  ])

  await prisma.notification.create({
    data: {
      userId: tx.request.borrowerId,
      title: 'Return Confirmed',
      description: `Your return of "${tx.request.listing.title}" has been confirmed. Trust score updated.`,
      actionLink: `/transactions/${tx.id}`,
    },
  })

  // Notify the next user in the waiting queue if any
  await notifyWaitlistUser(tx.request.listingId)

  return c.json({ success: true, message: 'Transaction completed' })
})

export { router as transactionRoutes }
