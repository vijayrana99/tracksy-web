import { NextRequest, NextResponse } from 'next/server'
import { verifyAccessTokenEdge } from '@/lib/auth/jwt.edge'
import { config as appConfig } from '@/lib/config'

const PUBLIC_PATHS = ['/login', '/register', '/api/auth', '/_next', '/favicon.ico']
const API_PATHS = ['/api/']

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  const isPublic = PUBLIC_PATHS.some(p => pathname.startsWith(p))
  if (isPublic) return NextResponse.next()

  const isApi = API_PATHS.some(p => pathname.startsWith(p))
  if (isApi) return NextResponse.next()

  const token = request.cookies.get('access_token')?.value
  if (!token) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  const jwtSecret = process.env.JWT_SECRET || appConfig.auth.jwtSecret
  if (!jwtSecret) {
    console.error('[middleware] JWT_SECRET is missing from both process.env and config')
    return NextResponse.redirect(new URL('/login', request.url))
  }

  try {
    await verifyAccessTokenEdge(token, jwtSecret)
    console.log('[middleware] JWT verified successfully for path:', pathname)
    return NextResponse.next()
  } catch (err: any) {
    console.error('[middleware] JWT verification failed:', err?.message || err, { pathname, tokenSnippet: token.substring(0, 10) })
    return NextResponse.redirect(new URL('/login', request.url))
  }
}

export const config = {
  matcher: ['/((?!_next|favicon.ico).*)'],
}
