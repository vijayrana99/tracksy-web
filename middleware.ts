import { NextRequest, NextResponse } from 'next/server'
import { verifyAccessTokenEdge } from '@/lib/auth/jwt.edge'

const PUBLIC_PATHS = ['/login', '/register', '/api/auth', '/_next', '/favicon.ico']

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  const isPublic = PUBLIC_PATHS.some(p => pathname.startsWith(p))
  if (isPublic) return NextResponse.next()

  const token = request.cookies.get('access_token')?.value
  if (!token) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  const jwtSecret = process.env.JWT_SECRET
  if (!jwtSecret) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  try {
    await verifyAccessTokenEdge(token, jwtSecret)
    return NextResponse.next()
  } catch {
    return NextResponse.redirect(new URL('/login', request.url))
  }
}

export const config = {
  matcher: ['/((?!_next|favicon.ico).*)'],
}
