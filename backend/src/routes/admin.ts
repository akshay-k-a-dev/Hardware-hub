import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { authenticate, requireRole } from '../middleware/auth.js'
import type { JWTPayload } from '../middleware/auth.js'
import { TrustEventType } from '@prisma/client'
import { createNotification } from '../lib/notifications.js'

const router = new Hono()

// All admin routes require authentication + ADMIN or SUPER_ADMIN role
router.use('*', authenticate)
router.use('*', requireRole('ADMIN', 'SUPER_ADMIN'))

// ─── DASHBOARD ──────────────────────────────────────────────────────────────

router.get('/dashboard', async (c) => {
  const [
    openReports,
    activeDisputes,
    flaggedUsers,
    totalUsers,
    totalListings,
    totalTransactions,
  ] = await Promise.all([
    prisma.report.count({ where: { status: 'PENDING' } }),
    prisma.dispute.count({ where: { status: { in: ['OPEN', 'EVIDENCE_SUBMITTED', 'UNDER_REVIEW'] } } }),
    prisma.user.count({ where: { isBanned: true } }),
    prisma.user.count(),
    prisma.listing.count({ where: { status: { not: 'DELETED' } } }),
    prisma.transaction.count(),
  ])

  return c.json({
    success: true,
    data: { openReports, activeDisputes, flaggedUsers, totalUsers, totalListings, totalTransactions },
  })
})

// ─── USER MODERATION ──────────────────────────────────────────────────────────

router.get('/users', async (c) => {
  const { q, isBanned, page = '1', limit = '20' } = c.req.query()

  const where: any = {}
  if (q) where.OR = [{ name: { contains: q, mode: 'insensitive' } }, { email: { contains: q, mode: 'insensitive' } }]
  if (isBanned !== undefined) where.isBanned = isBanned === 'true'

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      select: {
        id: true, name: true, email: true, role: true, photo: true,
        isBanned: true, bannedAt: true, createdAt: true,
        trustScore: { select: { score: true, riskLevel: true } },
        _count: { select: { listings: true, rentalRequests: true } },
      },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
      orderBy: { createdAt: 'desc' },
    }),
  ])

  return c.json({ success: true, data: users, meta: { total } })
})

const banSchema = z.object({ reason: z.string().min(3) })

router.patch('/users/:id/ban', zValidator('json', banSchema), async (c) => {
  const payload = c.get('user') as JWTPayload
  const userId = c.req.param('id')
  const { reason } = c.req.valid('json')

  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) return c.json({ success: false, error: 'User not found' }, 404)

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { isBanned: true, bannedAt: new Date(), banReason: reason },
    }),
    prisma.adminAction.create({
      data: {
        adminId: payload.sub,
        action: 'BAN_USER',
        targetUserId: userId,
        reason,
        previousState: { isBanned: user.isBanned },
        newState: { isBanned: true },
      },
    }),
  ])

  await createNotification(
    userId,
    'Account Suspended / Banned',
    `Your account has been suspended by an administrator. Reason: ${reason}`
  )

  return c.json({ success: true, message: 'User banned' })
})

router.patch('/users/:id/reinstate', async (c) => {
  const payload = c.get('user') as JWTPayload
  const userId = c.req.param('id')

  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) return c.json({ success: false, error: 'User not found' }, 404)

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { isBanned: false, bannedAt: null, banReason: null },
    }),
    prisma.adminAction.create({
      data: {
        adminId: payload.sub,
        action: 'REINSTATE_USER',
        targetUserId: userId,
        previousState: { isBanned: user.isBanned },
        newState: { isBanned: false },
      },
    }),
  ])

  await createNotification(
    userId,
    'Account Reinstated',
    'Your account has been successfully reinstated by an administrator.',
    '/dashboard'
  )

  return c.json({ success: true, message: 'User reinstated' })
})

// GET /api/admin/providers
router.get('/providers', async (c) => {
  const { status = 'PENDING', page = '1', limit = '20' } = c.req.query()

  const where: any = {}
  if (status) where.providerStatus = status

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        location: true,
        isProvider: true,
        providerStatus: true,
        createdAt: true,
      },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
      orderBy: { createdAt: 'desc' },
    }),
  ])

  return c.json({ success: true, data: users, meta: { total } })
})

// PATCH /api/admin/providers/:id/approve
router.patch('/providers/:id/approve', async (c) => {
  const payload = c.get('user') as JWTPayload
  const userId = c.req.param('id')

  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) return c.json({ success: false, error: 'User not found' }, 404)

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { isProvider: true, providerStatus: 'APPROVED' },
    }),
    prisma.adminAction.create({
      data: {
        adminId: payload.sub,
        action: 'REINSTATE_PROVIDER',
        targetUserId: userId,
        reason: 'Provider application approved',
        previousState: { isProvider: user.isProvider, providerStatus: user.providerStatus },
        newState: { isProvider: true, providerStatus: 'APPROVED' },
      },
    }),
  ])

  await createNotification(
    userId,
    'Provider Status Approved!',
    'Your application to become a hardware provider has been approved. You can now list hardware!',
    '/my-listings'
  )

  return c.json({ success: true, message: 'Provider approved' })
})

// PATCH /api/admin/providers/:id/reject
router.patch('/providers/:id/reject', async (c) => {
  const payload = c.get('user') as JWTPayload
  const userId = c.req.param('id')

  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) return c.json({ success: false, error: 'User not found' }, 404)

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { isProvider: false, providerStatus: 'REJECTED' },
    }),
    prisma.adminAction.create({
      data: {
        adminId: payload.sub,
        action: 'BAN_PROVIDER',
        targetUserId: userId,
        reason: 'Provider application rejected',
        previousState: { isProvider: user.isProvider, providerStatus: user.providerStatus },
        newState: { isProvider: false, providerStatus: 'REJECTED' },
      },
    }),
  ])

  await createNotification(
    userId,
    'Provider Status Application Rejected',
    'Your application to become a provider was rejected. Check your profile or contact support.',
    '/dashboard'
  )

  return c.json({ success: true, message: 'Provider rejected' })
})

// ─── REPORTS ──────────────────────────────────────────────────────────────────

router.get('/reports', async (c) => {
  const { status, page = '1', limit = '20' } = c.req.query()

  const where: any = {}
  if (status) where.status = status

  const [total, reports] = await Promise.all([
    prisma.report.count({ where }),
    prisma.report.findMany({
      where,
      include: {
        reporter: { select: { id: true, name: true, email: true } },
      },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
      orderBy: { createdAt: 'desc' },
    }),
  ])

  return c.json({ success: true, data: reports, meta: { total } })
})

router.patch('/reports/:id/resolve', zValidator('json', z.object({
  status: z.enum(['DISMISSED', 'ACTION_TAKEN']),
})), async (c) => {
  const payload = c.get('user') as JWTPayload
  const { status } = c.req.valid('json')

  const report = await prisma.report.update({
    where: { id: c.req.param('id') },
    data: { status, resolvedBy: payload.sub, resolvedAt: new Date() },
  })

  return c.json({ success: true, data: report })
})

// ─── DISPUTES ─────────────────────────────────────────────────────────────────

router.get('/disputes', async (c) => {
  const { status, page = '1', limit = '20' } = c.req.query()

  const where: any = {}
  if (status) where.status = status

  const [total, disputes] = await Promise.all([
    prisma.dispute.count({ where }),
    prisma.dispute.findMany({
      where,
      include: {
        openedBy: { select: { id: true, name: true } },
        transaction: {
          include: {
            request: {
              include: {
                listing: { select: { id: true, title: true } },
                borrower: { select: { id: true, name: true } },
              },
            },
          },
        },
        evidences: true,
      },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
      orderBy: { createdAt: 'desc' },
    }),
  ])

  return c.json({ success: true, data: disputes, meta: { total } })
})

router.patch('/disputes/:id/resolve', zValidator('json', z.object({
  resolution: z.enum(['BORROWER_WINS', 'PROVIDER_WINS', 'PARTIAL_RESOLUTION', 'MANUAL_SETTLEMENT']),
  notes: z.string().optional(),
})), async (c) => {
  const payload = c.get('user') as JWTPayload
  const { resolution, notes } = c.req.valid('json')

  const dispute = await prisma.dispute.findUnique({
    where: { id: c.req.param('id') },
    include: {
      transaction: {
        include: {
          request: { include: { listing: true } },
        },
      },
    },
  })

  if (!dispute) return c.json({ success: false, error: 'Dispute not found' }, 404)

  const losingUserId = resolution === 'BORROWER_WINS'
    ? dispute.transaction.request.listing.providerId
    : dispute.transaction.request.borrowerId

  await prisma.$transaction([
    prisma.dispute.update({
      where: { id: dispute.id },
      data: { status: 'RESOLVED', resolution, resolvedBy: payload.sub, resolvedAt: new Date() },
    }),
    prisma.trustEvent.create({
      data: {
        userId: losingUserId,
        eventType: TrustEventType.LOST_DISPUTE,
        delta: -30,
        description: `Lost dispute: ${dispute.reason}`,
      },
    }),
    prisma.trustScore.update({
      where: { userId: losingUserId },
      data: { score: { decrement: 30 }, disputesLost: { increment: 1 } },
    }),
    prisma.adminAction.create({
      data: {
        adminId: payload.sub,
        action: 'RESOLVE_DISPUTE',
        targetId: dispute.id,
        targetType: 'DISPUTE',
        reason: notes,
        newState: { resolution },
      },
    }),
  ])

  // Notify borrower
  await createNotification(
    dispute.transaction.request.borrowerId,
    'Transaction Dispute Resolved',
    `The dispute on transaction for "${dispute.transaction.request.listing.title}" has been resolved: ${resolution.replace('_', ' ')}.`,
    `/transactions/${dispute.transaction.id}`
  )

  // Notify lender (provider)
  await createNotification(
    dispute.transaction.request.listing.providerId,
    'Transaction Dispute Resolved',
    `The dispute on transaction for "${dispute.transaction.request.listing.title}" has been resolved: ${resolution.replace('_', ' ')}.`,
    `/transactions/${dispute.transaction.id}`
  )

  return c.json({ success: true, message: 'Dispute resolved' })
})

// ─── AUDIT LOGS ───────────────────────────────────────────────────────────────

router.get('/audit-logs', async (c) => {
  const { page = '1', limit = '50' } = c.req.query()

  const [total, logs] = await Promise.all([
    prisma.adminAction.count(),
    prisma.adminAction.findMany({
      include: {
        admin: { select: { id: true, name: true, email: true } },
        targetUser: { select: { id: true, name: true, email: true } },
      },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
      orderBy: { createdAt: 'desc' },
    }),
  ])

  return c.json({ success: true, data: logs, meta: { total } })
})

// ─── SUPER ADMIN: Admin Management ───────────────────────────────────────────

router.post('/admins', requireRole('SUPER_ADMIN'), zValidator('json', z.object({
  userId: z.string(),
})), async (c) => {
  const payload = c.get('user') as JWTPayload
  const { userId } = c.req.valid('json')

  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) return c.json({ success: false, error: 'User not found' }, 404)

  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { role: 'ADMIN' } }),
    prisma.adminAction.create({
      data: {
        adminId: payload.sub,
        action: 'CREATE_ADMIN',
        targetUserId: userId,
        previousState: { role: user.role },
        newState: { role: 'ADMIN' },
      },
    }),
  ])

  return c.json({ success: true, message: 'User promoted to Admin' })
})

router.delete('/admins/:id', requireRole('SUPER_ADMIN'), async (c) => {
  const payload = c.get('user') as JWTPayload
  const userId = c.req.param('id')

  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) return c.json({ success: false, error: 'User not found' }, 404)

  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { role: 'USER' } }),
    prisma.adminAction.create({
      data: {
        adminId: payload.sub,
        action: 'REMOVE_ADMIN',
        targetUserId: userId,
        previousState: { role: user.role },
        newState: { role: 'USER' },
      },
    }),
  ])

  return c.json({ success: true, message: 'Admin role removed' })
})

export { router as adminRoutes }
