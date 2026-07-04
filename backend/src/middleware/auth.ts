import { createMiddleware } from 'hono/factory'
import { HTTPException } from 'hono/http-exception'
import * as jose from 'jose'
import type { Role } from '@prisma/client'

export interface JWTPayload {
  sub: string    // userId
  email: string
  role: Role
  iat: number
  exp: number
}

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'hardwarehub-dev-secret-change-in-production'
)

export async function signToken(payload: Omit<JWTPayload, 'iat' | 'exp'>): Promise<string> {
  return new jose.SignJWT(payload as jose.JWTPayload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(JWT_SECRET)
}

export async function verifyToken(token: string): Promise<JWTPayload> {
  const { payload } = await jose.jwtVerify(token, JWT_SECRET)
  return payload as unknown as JWTPayload
}

export const authenticate = createMiddleware(async (c, next) => {
  const authHeader = c.req.header('Authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    throw new HTTPException(401, { message: 'Authentication required' })
  }

  const token = authHeader.slice(7)
  try {
    const payload = await verifyToken(token)
    c.set('user', payload)
    await next()
  } catch {
    throw new HTTPException(401, { message: 'Invalid or expired token' })
  }
})

export const requireRole = (...roles: Role[]) =>
  createMiddleware(async (c, next) => {
    const user = c.get('user') as JWTPayload
    if (!user) throw new HTTPException(401, { message: 'Authentication required' })
    if (!roles.includes(user.role)) {
      throw new HTTPException(403, { message: 'Insufficient permissions' })
    }
    await next()
  })

declare module 'hono' {
  interface ContextVariableMap {
    user: JWTPayload
  }
}
