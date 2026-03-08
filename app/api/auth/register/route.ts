import { NextResponse } from 'next/server';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db/client';
import { config, parseDurationToSeconds } from '@/lib/config';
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
  console.log('[api/auth/register] POST request received at the start of handler')
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON body' },
      { status: 400 }
    );
  }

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

  try {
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
  } catch (error) {
    console.error('[register] Error checking existing user:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const now = new Date();
  let refreshExpires = new Date(now);
  const refreshExpiresDays = parseInt(config.auth.refreshExpires.replace('d', ''), 10);
  refreshExpires.setDate(refreshExpires.getDate() + refreshExpiresDays);

  try {
    const result = await db.transaction(async (tx) => {
      console.log('[api/auth/register] Starting transaction. DB URL End:', config.db.url.slice(-20))
      const [user] = await tx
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

      console.log('[api/auth/register] User created:', user.id, 'Email:', user.email)

      await tx.insert(userPreferences).values({
        userId: user.id,
      });

      await tx.insert(pomodoroSettings).values({
        userId: user.id,
      });

      await tx.insert(notificationSettings).values({
        userId: user.id,
      });

      await tx.insert(extensionMetadata).values({
        userId: user.id,
      });

      let emailVerified = !!user.emailVerified;

      if (config.features.emailVerification) {
        const verificationToken = crypto.randomBytes(32).toString('hex');
        let verificationExpires = new Date(now);
        verificationExpires.setDate(verificationExpires.getDate() + 1);

        await tx.insert(emailVerifications).values({
          userId: user.id,
          token: verificationToken,
          expiresAt: verificationExpires,
        });

        emailVerified = false;
      }

      return { user, emailVerified };
    });

    const accessToken = await signAccessToken({
      userId: result.user.id,
      email: result.user.email,
    });

    const refreshToken = signRefreshToken();
    const refreshTokenHash = hashToken(refreshToken);

    await db.insert(refreshTokens).values({
      userId: result.user.id,
      tokenHash: refreshTokenHash,
      expiresAt: refreshExpires,
    });

    const isProduction = process.env.NODE_ENV === 'production'

    const response = NextResponse.json({
      user: {
        id: result.user.id,
        email: result.user.email,
        fullName: result.user.fullName,
        avatarUrl: result.user.avatarUrl,
        timezone: result.user.timezone,
        emailVerified: result.emailVerified,
        createdAt: result.user.createdAt,
        updatedAt: result.user.updatedAt,
      },
      accessToken,
      refreshToken,
      emailVerified: result.emailVerified,
    })

    response.cookies.set('access_token', accessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      path: '/',
      maxAge: parseDurationToSeconds(config.auth.accessExpires),
    })

    response.cookies.set('refresh_token', refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      path: '/api/auth/refresh',
      maxAge: 60 * 60 * 24 * refreshExpiresDays,
    })

    return response
  } catch (error) {
    console.error('[register] Error creating user:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
