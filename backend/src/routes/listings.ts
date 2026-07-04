import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { authenticate } from '../middleware/auth.js'
import type { JWTPayload } from '../middleware/auth.js'
import { ListingStatus } from '@prisma/client'
import { notifyWaitlistUser } from '../lib/notifications.js'

const router = new Hono()

const createListingSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().min(10).max(5000),
  categoryId: z.string(),
  brand: z.string().max(100).optional(),
  condition: z.enum(['NEW', 'USED', 'REFURBISHED']).default('USED'),
  listingType: z.enum(['RENT', 'LEND']),
  rentalPrice: z.number().positive().optional(),
  deposit: z.number().min(0).optional(),
  pickupLocation: z.string().min(3).max(200),
  rules: z.string().max(2000).optional(),
  totalQuantity: z.number().int().min(1).default(1),
  images: z.array(z.object({ url: z.string().url(), altText: z.string().optional(), order: z.number().int().optional() })).optional(),
})

const updateListingSchema = createListingSchema.partial()

const listingQuerySchema = z.object({
  q: z.string().optional(),
  categoryId: z.string().optional(),
  listingType: z.enum(['RENT', 'LEND']).optional(),
  condition: z.enum(['NEW', 'USED', 'REFURBISHED']).optional(),
  minPrice: z.coerce.number().optional(),
  maxPrice: z.coerce.number().optional(),
  availability: z.enum(['AVAILABLE', 'OUT_OF_STOCK']).optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'trust']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
})

// GET /api/listings — public, filterable
router.get('/', zValidator('query', listingQuerySchema), async (c) => {
  const { q, categoryId, listingType, condition, minPrice, maxPrice, availability, sort, page, limit } = c.req.valid('query')

  const where: any = {
    status: { in: ['AVAILABLE', 'LOW_STOCK', 'OUT_OF_STOCK'] },
    provider: { isBanned: false },
  }

  if (q) {
    where.OR = [
      { title: { contains: q, mode: 'insensitive' } },
      { brand: { contains: q, mode: 'insensitive' } },
      { category: { name: { contains: q, mode: 'insensitive' } } },
    ]
  }
  if (categoryId) where.categoryId = categoryId
  if (listingType) where.listingType = listingType
  if (condition) where.condition = condition
  if (availability === 'AVAILABLE') where.status = { in: ['AVAILABLE', 'LOW_STOCK'] }
  if (availability === 'OUT_OF_STOCK') where.status = 'OUT_OF_STOCK'
  if (minPrice !== undefined) where.rentalPrice = { ...where.rentalPrice, gte: minPrice }
  if (maxPrice !== undefined) where.rentalPrice = { ...where.rentalPrice, lte: maxPrice }

  const orderBy: any =
    sort === 'price_asc' ? { rentalPrice: 'asc' } :
    sort === 'price_desc' ? { rentalPrice: 'desc' } :
    sort === 'trust' ? { provider: { trustScore: { score: 'desc' } } } :
    { createdAt: 'desc' }

  const [total, listings] = await Promise.all([
    prisma.listing.count({ where }),
    prisma.listing.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      include: {
        category: { select: { id: true, name: true } },
        images: { orderBy: { order: 'asc' }, take: 1 },
        provider: {
          select: { id: true, name: true, photo: true, isVerified: true, trustScore: { select: { score: true, riskLevel: true } } },
        },
        _count: { select: { waitingQueues: true } },
      },
    }),
  ])

  return c.json({
    success: true,
    data: listings,
    meta: { total, page, limit, pages: Math.ceil(total / limit) },
  })
})

// GET /api/listings/:id
router.get('/:id', async (c) => {
  const listing = await prisma.listing.findUnique({
    where: { id: c.req.param('id') },
    include: {
      category: true,
      images: { orderBy: { order: 'asc' } },
      provider: {
        select: {
          id: true, name: true, photo: true, bio: true, location: true, isVerified: true,
          trustScore: { select: { score: true, riskLevel: true, completedRentals: true, completedLending: true } },
        },
      },
      _count: { select: { waitingQueues: true, rentalRequests: true } },
    },
  })

  if (!listing || listing.status === ListingStatus.DELETED) {
    return c.json({ success: false, error: 'Listing not found' }, 404)
  }

  return c.json({ success: true, data: listing })
})

// POST /api/listings — authenticated
router.post('/', authenticate, zValidator('json', createListingSchema), async (c) => {
  const payload = c.get('user') as JWTPayload
  const body = c.req.valid('json')

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { providerStatus: true },
  })

  if (!user || user.providerStatus !== 'APPROVED') {
    return c.json({
      success: false,
      error: 'Provider account pending approval. You must be approved by an administrator to create listings.',
      code: 'PENDING_PROVIDER_APPROVAL'
    }, 403)
  }

  if (body.listingType === 'RENT' && !body.rentalPrice) {
    return c.json({ success: false, error: 'Rental price is required for RENT type listings' }, 400)
  }

  const listing = await prisma.listing.create({
    data: {
      title: body.title,
      description: body.description,
      categoryId: body.categoryId,
      brand: body.brand,
      condition: body.condition,
      listingType: body.listingType,
      rentalPrice: body.rentalPrice,
      deposit: body.deposit,
      pickupLocation: body.pickupLocation,
      rules: body.rules,
      totalQuantity: body.totalQuantity,
      availableQty: body.totalQuantity,
      providerId: payload.sub,
      images: body.images ? { create: body.images } : undefined,
    },
    include: { images: true, category: true },
  })

  return c.json({ success: true, data: listing }, 201)
})

// PATCH /api/listings/:id
router.patch('/:id', authenticate, zValidator('json', updateListingSchema), async (c) => {
  const payload = c.get('user') as JWTPayload
  const listingId = c.req.param('id')
  const body = c.req.valid('json')

  const existing = await prisma.listing.findUnique({ where: { id: listingId } })
  if (!existing) return c.json({ success: false, error: 'Listing not found' }, 404)
  if (existing.providerId !== payload.sub) return c.json({ success: false, error: 'Forbidden' }, 403)

  const { images, ...data } = body
  
  // Calculate quantity delta to update availableQty
  let availableQtyUpdate = undefined
  if (body.totalQuantity !== undefined) {
    const qtyDelta = body.totalQuantity - existing.totalQuantity
    availableQtyUpdate = existing.availableQty + qtyDelta
  }

  const listing = await prisma.listing.update({
    where: { id: listingId },
    data: {
      ...data,
      ...(availableQtyUpdate !== undefined ? { availableQty: availableQtyUpdate } : {}),
    },
    include: { images: true, category: true },
  })

  // If status is AVAILABLE and we transitioned from 0 available to >0, notify waitlist
  if (
    listing.status === 'AVAILABLE' &&
    existing.availableQty === 0 &&
    listing.availableQty > 0
  ) {
    await notifyWaitlistUser(listingId)
  }

  return c.json({ success: true, data: listing })
})

// PATCH /api/listings/:id/status — pause/resume/delete
router.patch('/:id/status', authenticate, zValidator('json', z.object({ status: z.enum(['AVAILABLE', 'PAUSED', 'DELETED']) })), async (c) => {
  const payload = c.get('user') as JWTPayload
  const listingId = c.req.param('id')
  const { status } = c.req.valid('json')

  const existing = await prisma.listing.findUnique({ where: { id: listingId } })
  if (!existing) return c.json({ success: false, error: 'Listing not found' }, 404)
  if (existing.providerId !== payload.sub) return c.json({ success: false, error: 'Forbidden' }, 403)

  const listing = await prisma.listing.update({
    where: { id: listingId },
    data: { status },
  })

  // If transitioning to AVAILABLE, notify waitlist if we have stock
  if (status === 'AVAILABLE' && existing.status !== 'AVAILABLE' && listing.availableQty > 0) {
    await notifyWaitlistUser(listingId)
  }

  return c.json({ success: true, data: listing })
})

// GET /api/listings/my/listings — provider's own listings
router.get('/my/listings', authenticate, async (c) => {
  const payload = c.get('user') as JWTPayload

  const listings = await prisma.listing.findMany({
    where: { providerId: payload.sub, status: { not: 'DELETED' } },
    include: {
      category: { select: { id: true, name: true } },
      images: { orderBy: { order: 'asc' }, take: 1 },
      _count: { select: { waitingQueues: true, rentalRequests: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  return c.json({ success: true, data: listings })
})

export { router as listingRoutes }
