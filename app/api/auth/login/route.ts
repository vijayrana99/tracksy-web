import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db/client';
import { config, parseDurationToSeconds } from '@/lib/config';
import { signAccessToken, signRefreshToken, hashToken } from '@/lib/auth/jwt';
import { validators } from '@/lib/validators';
import { authRateLimit } from '@/lib/rate-limit';
import {
  users,
  userPreferences,
  pomodoroSettings,
  notificationSettings,
  extensionMetadata,
  refreshTokens,
} from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export async function POST(request: Request) {
  console.log('[api/auth/login] POST request received at the start of handler')
  const clientIp = request.headers.get('x-forwarded-for') || 'unknown';
  const rateLimitResult = authRateLimit(clientIp);

  if (!rateLimitResult.success) {
    return NextResponse.json(
      { error: 'Rate limit exceeded', retryAfter: rateLimitResult.resetAt },
      { status: 429, headers: { 'Retry-After': String(rateLimitResult.resetAt) } }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON body' },
      { status: 400 }
    );
  }

  const parsed = validators.auth.login.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid request', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { email, password } = parsed.data;

  try {
    const [user] = await db
      .select({
        id: users.id,
        email: users.email,
        passwordHash: users.passwordHash,
        fullName: users.fullName,
        avatarUrl: users.avatarUrl,
        timezone: users.timezone,
        emailVerified: users.emailVerified,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .where(eq(users.email, email.toLowerCase()))
      .limit(1);

    console.log('[api/auth/login] User lookup result:', user ? 'Found' : 'Not Found', 'Email:', email.toLowerCase(), 'DB URL End:', config.db.url.slice(-20))

    if (!user || !user.passwordHash) {
      console.log('[api/auth/login] User not found or no password hash')
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    console.log('[api/auth/login] Password valid:', isValid)

    if (!isValid) {
      console.log('[api/auth/login] Password mismatch for user:', user.email)
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    const now = new Date();
    let refreshExpires = new Date(now);
    const refreshExpiresDays = parseInt(config.auth.refreshExpires.replace('d', ''), 10);
    refreshExpires.setDate(refreshExpires.getDate() + refreshExpiresDays);

    const accessToken = await signAccessToken({
      userId: user.id,
      email: user.email,
    });

    const refreshToken = signRefreshToken();
    const refreshTokenHash = hashToken(refreshToken);

    await db.insert(refreshTokens).values({
      userId: user.id,
      tokenHash: refreshTokenHash,
      expiresAt: refreshExpires,
    });

    const isProduction = process.env.NODE_ENV === 'production'

    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        avatarUrl: user.avatarUrl,
        timezone: user.timezone,
        emailVerified: !!user.emailVerified,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      accessToken,
      refreshToken,
      emailVerified: !!user.emailVerified,
    })

    // Access token cookie — short-lived, matches JWT expiry
    response.cookies.set('access_token', accessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      path: '/',
      maxAge: parseDurationToSeconds(config.auth.accessExpires),
    })

    // Refresh token cookie — long-lived (default 90d)
    response.cookies.set('refresh_token', refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      path: '/api/auth/refresh',
      maxAge: 60 * 60 * 24 * refreshExpiresDays,
    })

    return response
  } catch (error) {
    console.error('[login] Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
