import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { requireAuth } from '@/lib/auth/middleware';
import { validators } from '@/lib/validators';
import { refreshTokens } from '@/lib/db/schema';
import { eq, and, isNull } from 'drizzle-orm';
import { hashToken } from '@/lib/auth/jwt';

export async function POST(request: Request) {
  let authUser;
  try {
    authUser = await requireAuth(request.headers);
  } catch (error) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  const body = await request.json();
  const parsed = validators.auth.logout.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid request', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { refreshToken } = parsed.data;
  const tokenHash = hashToken(refreshToken);

  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(refreshTokens.tokenHash, tokenHash),
        eq(refreshTokens.userId, authUser.userId)
      )
    );

  const response = NextResponse.json({ ok: true })

  // Clear both auth cookies
  response.cookies.set('access_token', '', { maxAge: 0, path: '/' })
  response.cookies.set('refresh_token', '', { maxAge: 0, path: '/api/auth/refresh' })

  return response
}
