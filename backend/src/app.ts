import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'
import { prettyJSON } from 'hono/pretty-json'
import { secureHeaders } from 'hono/secure-headers'

import { authRoutes } from './routes/auth.js'
import { userRoutes } from './routes/users.js'
import { listingRoutes } from './routes/listings.js'
import { categoryRoutes } from './routes/categories.js'
import { rentalRoutes } from './routes/rentals.js'
import { transactionRoutes } from './routes/transactions.js'
import { waitingListRoutes } from './routes/waiting-list.js'
import { trustRoutes } from './routes/trust.js'
import { notificationRoutes } from './routes/notifications.js'
import { reportRoutes } from './routes/reports.js'
import { disputeRoutes } from './routes/disputes.js'
import { adminRoutes } from './routes/admin.js'
import { errorHandler } from './middleware/error-handler.js'

const app = new Hono()

// Global middleware
app.use('*', cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}))
app.use('*', logger())
app.use('*', prettyJSON())
app.use('*', secureHeaders())

// Health check
app.get('/health', (c) => c.json({ status: 'ok', service: 'HardwareHub API' }))

// API routes
app.route('/api/auth', authRoutes)
app.route('/api/users', userRoutes)
app.route('/api/listings', listingRoutes)
app.route('/api/categories', categoryRoutes)
app.route('/api/rentals', rentalRoutes)
app.route('/api/transactions', transactionRoutes)
app.route('/api/waiting-list', waitingListRoutes)
app.route('/api/trust', trustRoutes)
app.route('/api/notifications', notificationRoutes)
app.route('/api/reports', reportRoutes)
app.route('/api/disputes', disputeRoutes)
app.route('/api/admin', adminRoutes)

// 404 handler
app.notFound((c) => c.json({ success: false, error: 'Route not found' }, 404))

// Error handler
app.onError(errorHandler)

export { app }
