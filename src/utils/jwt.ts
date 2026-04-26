/**
 * JWT Utility Functions
 * Generates and validates JWT tokens for authentication
 */

export interface TokenPayload {
  userId: string
  email: string
  role: string
  name: string
}

// Create a simple JWT token (HMAC-SHA256 simulation for edge runtime)
export async function createToken(payload: TokenPayload, secret: string = 'careconnect-secret-2024'): Promise<string> {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const body = btoa(JSON.stringify({
    ...payload,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60) // 7 days
  }))
  const signature = btoa(`${header}.${body}.${secret}`)
  return `${header}.${body}.${signature}`
}

export function hashPassword(password: string): string {
  // In production use bcrypt. For demo: simple hash
  return `hashed_${password}`
}

export function verifyPassword(password: string, hash: string): boolean {
  return hash === `hashed_${password}` || hash === password
}

export function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export function generateId(prefix: string = ''): string {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).substr(2, 5)}`
}
