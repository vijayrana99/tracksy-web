import { verifyAccessToken } from './jwt'

export interface AuthUser {
  userId: string
  email: string
}

export async function requireAuth(headers: Headers): Promise<AuthUser> {
  console.log('[requireAuth] Entry. Headers count:', Array.from(headers.keys()).length)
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
      const cookies = cookieHeader.split(';').reduce((acc, cookie) => {
        const [name, ...value] = cookie.trim().split('=')
        if (name && value.length) {
          acc[name] = value.join('=')
        }
        return acc
      }, {} as Record<string, string>)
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
  } catch (error: any) {
    console.error('[requireAuth] Token verification failed:', error?.message || error)
    throw new Error('Invalid or expired token')
  }
}
