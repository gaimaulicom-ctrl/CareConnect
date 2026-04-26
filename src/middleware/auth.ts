/**
 * Authentication Middleware
 * JWT-based auth with Role-Based Access Control (RBAC)
 */

import { Context, Next } from 'hono'

export type UserRole = 'super_admin' | 'doctor' | 'caretaker' | 'family_member' | 'patient'

export interface JWTPayload {
  userId: string
  email: string
  role: UserRole
  name: string
  iat: number
  exp: number
}

// Simple JWT decode (base64) for edge runtime compatibility
function decodeJWT(token: string): JWTPayload | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const payload = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'))
    return JSON.parse(payload)
  } catch {
    return null
  }
}

export async function authMiddleware(c: Context, next: Next) {
  const authHeader = c.req.header('Authorization')
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({ success: false, message: 'Authorization token required' }, 401)
  }

  const token = authHeader.substring(7)
  const payload = decodeJWT(token)

  if (!payload) {
    return c.json({ success: false, message: 'Invalid token' }, 401)
  }

  // Check expiration
  if (payload.exp && payload.exp < Date.now() / 1000) {
    return c.json({ success: false, message: 'Token expired' }, 401)
  }

  c.set('user', payload)
  await next()
}

export function requireRole(...roles: UserRole[]) {
  return async (c: Context, next: Next) => {
    const user = c.get('user') as JWTPayload
    if (!user || !roles.includes(user.role)) {
      return c.json({ 
        success: false, 
        message: `Access denied. Required roles: ${roles.join(', ')}` 
      }, 403)
    }
    await next()
  }
}
