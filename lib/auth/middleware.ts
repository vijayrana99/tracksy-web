import { verifyAccessToken } from './jwt'

export interface AuthUser {
  userId: string
  email: string
}

export async function requireAuth(headers: Headers): Promise<AuthUser> {
  let authHeader = headers.get('Authorization')
  let token: string | undefined

  if (authHeader) {
    const parts = authHeader.split(' ')
    if (parts.length === 2 && parts[0] === 'Bearer') {
      token = parts[1]
    }
  }

  if (!token) {
    const cookieHeader = headers.get('cookie')
    if (cookieHeader) {
      const cookies = Object.fromEntries(
        cookieHeader.split('; ').map(c => c.split('='))
      )
      token = cookies['access_token']
    }
  }

  if (!token) {
    throw new Error('Missing authorization header')
  }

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
