import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { prisma } from '../lib/prisma.js'
import { signToken, authenticate } from '../middleware/auth.js'
import type { JWTPayload } from '../middleware/auth.js'

const router = new Hono()

const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(100),
  location: z.string().optional(),
  registerAsProvider: z.boolean().optional(),
})

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
})

// POST /api/auth/register
router.post('/register', zValidator('json', registerSchema), async (c) => {
  const body = c.req.valid('json')

  const existing = await prisma.user.findUnique({ where: { email: body.email } })
  if (existing) {
    return c.json({ success: false, error: 'Email already registered' }, 409)
  }

  const passwordHash = await bcrypt.hash(body.password, 12)

  const user = await prisma.user.create({
    data: {
      name: body.name,
      email: body.email,
      passwordHash,
      location: body.location,
      isProvider: false,
      providerStatus: body.registerAsProvider ? 'PENDING' : 'NONE',
      trustScore: {
        create: { score: 0 },
      },
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isProvider: true,
      providerStatus: true,
      createdAt: true,
    },
  })

  const token = await signToken({ sub: user.id, email: user.email, role: user.role })

  return c.json({ success: true, data: { user, token } }, 201)
})

// POST /api/auth/login
router.post('/login', zValidator('json', loginSchema), async (c) => {
  const body = c.req.valid('json')

  const user = await prisma.user.findUnique({ where: { email: body.email } })
  if (!user) {
    return c.json({ success: false, error: 'Invalid credentials' }, 401)
  }

  if (user.isBanned) {
    return c.json({ success: false, error: 'Account suspended. Contact support.' }, 403)
  }

  const valid = await bcrypt.compare(body.password, user.passwordHash)
  if (!valid) {
    return c.json({ success: false, error: 'Invalid credentials' }, 401)
  }

  const token = await signToken({ sub: user.id, email: user.email, role: user.role })

  return c.json({
    success: true,
    data: {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        photo: user.photo,
        isVerified: user.isVerified,
        isProvider: user.isProvider,
        providerStatus: user.providerStatus,
      },
      token,
    },
  })
})

// GET /api/auth/me
router.get('/me', authenticate, async (c) => {
  const payload = c.get('user') as JWTPayload

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      photo: true,
      bio: true,
      location: true,
      isVerified: true,
      isProvider: true,
      providerStatus: true,
      createdAt: true,
      trustScore: true,
    },
  })

  if (!user) {
    return c.json({ success: false, error: 'User not found' }, 404)
  }

  return c.json({ success: true, data: user })
})

export { router as authRoutes }
