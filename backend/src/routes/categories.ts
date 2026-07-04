import { Hono } from 'hono'
import { prisma } from '../lib/prisma.js'

const router = new Hono()

// GET /api/categories
router.get('/', async (c) => {
  const categories = await prisma.category.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { listings: true } } },
  })
  return c.json({ success: true, data: categories })
})

// GET /api/categories/:id
router.get('/:id', async (c) => {
  const cat = await prisma.category.findUnique({
    where: { id: c.req.param('id') },
    include: { _count: { select: { listings: true } } },
  })
  if (!cat) return c.json({ success: false, error: 'Category not found' }, 404)
  return c.json({ success: true, data: cat })
})

export { router as categoryRoutes }
