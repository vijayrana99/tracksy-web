import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { db } from '@/lib/db/client';
import { config } from '@/lib/config';
import { signAccessToken, signRefreshToken, hashToken } from '@/lib/auth/jwt';
import { validators } from '@/lib/validators';
import { users, refreshTokens } from '@/lib/db/schema';
import { eq, and, isNull } from 'drizzle-orm';

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = validators.auth.refresh.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid request', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { refreshToken, deviceId } = parsed.data;

  const tokenHash = hashToken(refreshToken);
  const now = new Date();

  const [existingToken] = await db
    .select()
    .from(refreshTokens)
    .where(
      and(
        eq(refreshTokens.tokenHash, tokenHash),
        isNull(refreshTokens.revokedAt)
      )
    )
    .limit(1);

  if (!existingToken) {
    return NextResponse.json(
      { error: 'Invalid or expired refresh token' },
      { status: 401 }
    );
  }

  if (existingToken.expiresAt < now) {
    return NextResponse.json(
      { error: 'Refresh token has expired' },
      { status: 401 }
    );
  }

  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      fullName: users.fullName,
      avatarUrl: users.avatarUrl,
      timezone: users.timezone,
      emailVerified: users.emailVerified,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
    })
    .from(users)
    .where(eq(users.id, existingToken.userId))
    .limit(1);

  if (!user) {
    return NextResponse.json(
      { error: 'User not found' },
      { status: 404 }
    );
  }

  await db
    .update(refreshTokens)
    .set({ revokedAt: now })
    .where(eq(refreshTokens.id, existingToken.id));

  const newRefreshExpires = new Date(now);
  const refreshExpiresDays = parseInt(config.auth.refreshExpires.replace('d', ''), 10);
  newRefreshExpires.setDate(newRefreshExpires.getDate() + refreshExpiresDays);

  const newRefreshToken = signRefreshToken();
  const newRefreshTokenHash = hashToken(newRefreshToken);

  await db.insert(refreshTokens).values({
    userId: user.id,
    tokenHash: newRefreshTokenHash,
    deviceId: deviceId || existingToken.deviceId,
    expiresAt: newRefreshExpires,
  });

  const accessToken = await signAccessToken({
    userId: user.id,
    email: user.email,
  });

  return NextResponse.json({
    accessToken,
    refreshToken: newRefreshToken,
  });
}
