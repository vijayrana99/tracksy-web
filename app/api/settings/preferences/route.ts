import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { requireAuth } from '@/lib/auth/middleware';
import { userPreferences } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export async function PUT(request: Request) {
  try {
    const authUser = await requireAuth(request.headers);
    const userId = authUser.userId;

    const body = await request.json();
    const data = {
      ...(body.nightMode !== undefined && { nightMode: body.nightMode }),
      ...(body.viewTimeInBadge !== undefined && { viewTimeInBadge: body.viewTimeInBadge }),
      ...(body.inactivityIntervalS !== undefined && { inactivityIntervalS: body.inactivityIntervalS }),
      ...(body.dailyNotificationEnabled !== undefined && { dailyNotificationEnabled: body.dailyNotificationEnabled }),
      ...(body.dailyNotificationTimeMs !== undefined && { dailyNotificationTimeMs: body.dailyNotificationTimeMs }),
      ...(body.allowBlockDeferral !== undefined && { allowBlockDeferral: body.allowBlockDeferral }),
      ...(body.showChangelog !== undefined && { showChangelog: body.showChangelog }),
      ...(body.timezone !== undefined && { timezone: body.timezone }),
    };

    const [result] = await db
      .insert(userPreferences)
      .values({ userId, ...data })
      .onConflictDoUpdate({
        target: userPreferences.userId,
        set: { ...data, updatedAt: new Date() },
      })
      .returning({ updatedAt: userPreferences.updatedAt });

    return NextResponse.json({
      ok: true,
      updatedAt: result.updatedAt.toISOString(),
    });
  } catch (error) {
    console.error('[settings/preferences] PUT error:', error);
    return NextResponse.json(
      { error: 'Failed to update preferences' },
      { status: 500 }
    );
  }
}
