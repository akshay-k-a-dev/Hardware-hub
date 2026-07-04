import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { authenticate } from '../middleware/auth.js'
import type { JWTPayload } from '../middleware/auth.js'

const router = new Hono()

const createReportSchema = z.object({
  targetType: z.enum(['LISTING', 'PROVIDER', 'BORROWER']),
  targetId: z.string(),
  reason: z.string().min(3).max(200),
  description: z.string().max(2000).optional(),
})

// POST /api/reports
router.post('/', authenticate, zValidator('json', createReportSchema), async (c) => {
  const payload = c.get('user') as JWTPayload
  const body = c.req.valid('json')

  const report = await prisma.report.create({
    data: {
      ...body,
      reporterId: payload.sub,
      listingId: body.targetType === 'LISTING' ? body.targetId : undefined,
    },
  })

  return c.json({ success: true, data: report }, 201)
})

// GET /api/reports/my — user's own reports
router.get('/my', authenticate, async (c) => {
  const payload = c.get('user') as JWTPayload

  const reports = await prisma.report.findMany({
    where: { reporterId: payload.sub },
    orderBy: { createdAt: 'desc' },
  })

  return c.json({ success: true, data: reports })
})

export { router as reportRoutes }
