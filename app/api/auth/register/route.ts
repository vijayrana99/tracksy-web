import { NextResponse } from 'next/server';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db/client';
import { config } from '@/lib/config';
import { signAccessToken, signRefreshToken, hashToken } from '@/lib/auth/jwt';
import { validators } from '@/lib/validators';
import {
  users,
  userPreferences,
  pomodoroSettings,
  notificationSettings,
  extensionMetadata,
  emailVerifications,
  refreshTokens,
} from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = validators.auth.register.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid request', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { email, password, fullName } = parsed.data;

  if (!config.features.registration) {
    return NextResponse.json(
      { error: 'Registration is disabled' },
      { status: 403 }
    );
  }

  const existingUser = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email.toLowerCase()))
    .limit(1);

  if (existingUser.length > 0) {
    return NextResponse.json(
      { error: 'Email already in use' },
      { status: 409 }
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const now = new Date();
  let refreshExpires = new Date(now);
  const refreshExpiresDays = parseInt(config.auth.refreshExpires.replace('d', ''), 10);
  refreshExpires.setDate(refreshExpires.getDate() + refreshExpiresDays);

  const [user] = await db
    .insert(users)
    .values({
      email: email.toLowerCase(),
      passwordHash,
      fullName: fullName ?? null,
      emailVerified: config.features.emailVerification ? null : now,
    })
    .returning({
      id: users.id,
      email: users.email,
      fullName: users.fullName,
      avatarUrl: users.avatarUrl,
      timezone: users.timezone,
      emailVerified: users.emailVerified,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
    });

  await db.insert(userPreferences).values({
    userId: user.id,
  });

  await db.insert(pomodoroSettings).values({
    userId: user.id,
  });

  await db.insert(notificationSettings).values({
    userId: user.id,
  });

  await db.insert(extensionMetadata).values({
    userId: user.id,
  });

  let emailVerified = !!user.emailVerified;

  if (config.features.emailVerification) {
    const verificationToken = crypto.randomBytes(32).toString('hex');
    let verificationExpires = new Date(now);
    verificationExpires.setDate(verificationExpires.getDate() + 1);

    await db.insert(emailVerifications).values({
      userId: user.id,
      token: verificationToken,
      expiresAt: verificationExpires,
    });

    emailVerified = false;
  }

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

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      avatarUrl: user.avatarUrl,
      timezone: user.timezone,
      emailVerified,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
    accessToken,
    refreshToken,
    emailVerified,
  });
}
