import type { Context } from 'hono'
import type { StatusCode } from 'hono/utils/http-status'

export function errorHandler(err: Error, c: Context) {
  console.error('[ERROR]', err)

  if (err.message.includes('Unique constraint')) {
    return c.json({ success: false, error: 'Resource already exists' }, 409 as any)
  }

  if (err.message.includes('Record to update not found') || err.message.includes('No record')) {
    return c.json({ success: false, error: 'Resource not found' }, 404 as any)
  }

  return c.json({
    success: false,
    error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error',
  }, 500 as any)
}
