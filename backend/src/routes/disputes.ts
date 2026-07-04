import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { authenticate } from '../middleware/auth.js'
import type { JWTPayload } from '../middleware/auth.js'
import { createNotification } from '../lib/notifications.js'

const router = new Hono()

const createDisputeSchema = z.object({
  transactionId: z.string(),
  reason: z.string().min(3).max(200),
  description: z.string().max(5000).optional(),
})

const addEvidenceSchema = z.object({
  type: z.enum(['IMAGE', 'TEXT', 'COMMUNICATION', 'PICKUP_PROOF', 'RETURN_PROOF']),
  content: z.string().min(1),
})

// POST /api/disputes
router.post('/', authenticate, zValidator('json', createDisputeSchema), async (c) => {
  const payload = c.get('user') as JWTPayload
  const body = c.req.valid('json')

  const tx = await prisma.transaction.findUnique({
    where: { id: body.transactionId },
    include: { request: { include: { listing: true } } },
  })

  if (!tx) return c.json({ success: false, error: 'Transaction not found' }, 404)

  const isParty = tx.request.borrowerId === payload.sub || tx.request.listing.providerId === payload.sub
  if (!isParty) return c.json({ success: false, error: 'Forbidden' }, 403)

  if (!['ACTIVE', 'OVERDUE', 'RETURNED'].includes(tx.status)) {
    return c.json({ success: false, error: 'Can only open dispute on active transactions' }, 400)
  }

  const [dispute] = await prisma.$transaction([
    prisma.dispute.create({
      data: {
        transactionId: body.transactionId,
        openedById: payload.sub,
        reason: body.reason,
        description: body.description,
      },
    }),
    prisma.transaction.update({
      where: { id: body.transactionId },
      data: { status: 'DISPUTED' },
    }),
  ])

  const counterpartyId = tx.request.borrowerId === payload.sub
    ? tx.request.listing.providerId
    : tx.request.borrowerId

  await createNotification(
    counterpartyId,
    'Dispute Opened on Transaction',
    `A dispute has been opened for the transaction of "${tx.request.listing.title}". Please review and provide evidence.`,
    `/transactions/${tx.id}`
  )

  return c.json({ success: true, data: dispute }, 201)
})

// GET /api/disputes/:id
router.get('/:id', authenticate, async (c) => {
  const payload = c.get('user') as JWTPayload
  const dispute = await prisma.dispute.findUnique({
    where: { id: c.req.param('id') },
    include: {
      evidences: { include: { submittedBy: { select: { id: true, name: true, photo: true } } } },
      openedBy: { select: { id: true, name: true, photo: true } },
      transaction: {
        include: {
          request: {
            include: {
              listing: { select: { id: true, title: true, providerId: true } },
              borrower: { select: { id: true, name: true } },
            },
          },
        },
      },
    },
  })

  if (!dispute) return c.json({ success: false, error: 'Dispute not found' }, 404)

  const isParty =
    dispute.transaction.request.borrowerId === payload.sub ||
    dispute.transaction.request.listing.providerId === payload.sub

  if (!isParty) return c.json({ success: false, error: 'Forbidden' }, 403)

  return c.json({ success: true, data: dispute })
})

// POST /api/disputes/:id/evidence
router.post('/:id/evidence', authenticate, zValidator('json', addEvidenceSchema), async (c) => {
  const payload = c.get('user') as JWTPayload
  const body = c.req.valid('json')

  const dispute = await prisma.dispute.findUnique({
    where: { id: c.req.param('id') },
    include: {
      transaction: {
        include: { request: { include: { listing: true } } },
      },
    },
  })

  if (!dispute) return c.json({ success: false, error: 'Dispute not found' }, 404)
  if (!['OPEN', 'EVIDENCE_SUBMITTED'].includes(dispute.status)) {
    return c.json({ success: false, error: 'Dispute no longer accepting evidence' }, 400)
  }

  const isParty =
    dispute.transaction.request.borrowerId === payload.sub ||
    dispute.transaction.request.listing.providerId === payload.sub

  if (!isParty) return c.json({ success: false, error: 'Forbidden' }, 403)

  const [evidence] = await prisma.$transaction([
    prisma.evidence.create({
      data: {
        disputeId: dispute.id,
        submittedById: payload.sub,
        type: body.type,
        content: body.content,
      },
    }),
    prisma.dispute.update({
      where: { id: dispute.id },
      data: { status: 'EVIDENCE_SUBMITTED' },
    }),
  ])

  return c.json({ success: true, data: evidence }, 201)
})

// GET /api/disputes/my — user's disputes
router.get('/my', authenticate, async (c) => {
  const payload = c.get('user') as JWTPayload

  const disputes = await prisma.dispute.findMany({
    where: { openedById: payload.sub },
    include: {
      transaction: {
        include: { request: { include: { listing: { select: { id: true, title: true } } } } },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  return c.json({ success: true, data: disputes })
})

export { router as disputeRoutes }
