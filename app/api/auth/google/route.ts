import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { config } from '@/lib/config';
import { signAccessToken, signRefreshToken, hashToken, verifyGoogleToken } from '@/lib/auth/jwt';
import { validators } from '@/lib/validators';
import {
  users,
  userPreferences,
  pomodoroSettings,
  notificationSettings,
  extensionMetadata,
  oauthAccounts,
  refreshTokens,
} from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

export async function POST(request: Request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON body' },
      { status: 400 }
    );
  }

  const parsed = validators.auth.google.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid request', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  if (!config.features.googleAuth) {
    return NextResponse.json(
      { error: 'Google authentication is disabled' },
      { status: 403 }
    );
  }

  const { idToken, deviceId } = parsed.data;

  let googleUser: { userId: string; email: string };
  try {
    googleUser = await verifyGoogleToken(idToken);
  } catch (error) {
    return NextResponse.json(
      { error: 'Invalid Google token' },
      { status: 401 }
    );
  }

  try {
    const existingOAuth = await db
      .select()
      .from(oauthAccounts)
      .where(
        and(
          eq(oauthAccounts.provider, 'google'),
          eq(oauthAccounts.providerUid, googleUser.userId)
        )
      )
      .limit(1);

    let user: {
      id: string;
      email: string;
      fullName: string | null;
      avatarUrl: string | null;
      timezone: string | null;
      emailVerified: Date | null;
      createdAt: Date;
      updatedAt: Date;
    };

    if (existingOAuth.length > 0) {
      const [existingUser] = await db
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
        .where(eq(users.id, existingOAuth[0].userId))
        .limit(1);

      if (!existingUser) {
        return NextResponse.json(
          { error: 'User not found' },
          { status: 404 }
        );
      }

      user = existingUser;
    } else {
      const existingUserByEmail = await db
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
        .where(eq(users.email, googleUser.email.toLowerCase()))
        .limit(1);

      const now = new Date();

      if (existingUserByEmail.length > 0) {
        await db.insert(oauthAccounts).values({
          userId: existingUserByEmail[0].id,
          provider: 'google',
          providerUid: googleUser.userId,
        });

        user = existingUserByEmail[0];
      } else {
        const result = await db.transaction(async (tx) => {
          const [newUser] = await tx
            .insert(users)
            .values({
              email: googleUser.email.toLowerCase(),
              passwordHash: null,
              fullName: null,
              avatarUrl: null,
              emailVerified: now,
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

          await tx.insert(userPreferences).values({
            userId: newUser.id,
          });

          await tx.insert(pomodoroSettings).values({
            userId: newUser.id,
          });

          await tx.insert(notificationSettings).values({
            userId: newUser.id,
          });

          await tx.insert(extensionMetadata).values({
            userId: newUser.id,
          });

          await tx.insert(oauthAccounts).values({
            userId: newUser.id,
            provider: 'google',
            providerUid: googleUser.userId,
          });

          return newUser;
        });

        user = result;
      }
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
      deviceId: deviceId || null,
      expiresAt: refreshExpires,
    });

    return NextResponse.json({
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
    });
  } catch (error) {
    console.error('[google] Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
