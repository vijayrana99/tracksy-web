import { verifyAccessToken } from './jwt'

export interface AuthUser {
  userId: string
  email: string
}

export async function requireAuth(headers: Headers): Promise<AuthUser> {
  const authHeader = headers.get('Authorization')
  
  if (!authHeader) {
    throw new Error('Missing authorization header')
  }

  const parts = authHeader.split(' ')
  
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    throw new Error('Invalid authorization header format')
  }

  const token = parts[1]

  try {
    const payload = await verifyAccessToken(token)
    return {
      userId: payload.userId,
      email: payload.email,
    }
  } catch (error) {
    throw new Error('Invalid or expired token')
  }
}
