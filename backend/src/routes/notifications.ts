import { Hono } from 'hono'
import { prisma } from '../lib/prisma.js'
import { authenticate } from '../middleware/auth.js'
import type { JWTPayload } from '../middleware/auth.js'

const router = new Hono()

// GET /api/notifications
router.get('/', authenticate, async (c) => {
  const payload = c.get('user') as JWTPayload

  const notifications = await prisma.notification.findMany({
    where: { userId: payload.sub },
    orderBy: { createdAt: 'desc' },
    take: 50,
  })

  const unreadCount = await prisma.notification.count({
    where: { userId: payload.sub, read: false },
  })

  return c.json({ success: true, data: notifications, meta: { unreadCount } })
})

// PATCH /api/notifications/:id/read
router.patch('/:id/read', authenticate, async (c) => {
  const payload = c.get('user') as JWTPayload

  const notif = await prisma.notification.findUnique({ where: { id: c.req.param('id') } })
  if (!notif || notif.userId !== payload.sub) return c.json({ success: false, error: 'Not found' }, 404)

  await prisma.notification.update({ where: { id: notif.id }, data: { read: true } })
  return c.json({ success: true })
})

// PATCH /api/notifications/read-all
router.patch('/read-all', authenticate, async (c) => {
  const payload = c.get('user') as JWTPayload

  await prisma.notification.updateMany({
    where: { userId: payload.sub, read: false },
    data: { read: true },
  })

  return c.json({ success: true })
})

export { router as notificationRoutes }
