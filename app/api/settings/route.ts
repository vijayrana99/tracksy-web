import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { requireAuth } from '@/lib/auth/middleware';
import {
  userPreferences,
  notificationSettings,
  blockedDomains,
  timeRestrictions,
  timeNotifications,
  blockDeferrals,
  pomodoroSettings,
} from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export async function GET(request: Request) {
  try {
    const authUser = await requireAuth(request.headers);
    const userId = authUser.userId;

    const [preferences] = await db
      .select()
      .from(userPreferences)
      .where(eq(userPreferences.userId, userId))
      .limit(1);

    const [notificationSetting] = await db
      .select()
      .from(notificationSettings)
      .where(eq(notificationSettings.userId, userId))
      .limit(1);

    const blocked = await db
      .select({ domain: blockedDomains.domain })
      .from(blockedDomains)
      .where(eq(blockedDomains.userId, userId));

    const restrictions = await db
      .select({
        domain: timeRestrictions.domain,
        limitSeconds: timeRestrictions.limitSeconds,
      })
      .from(timeRestrictions)
      .where(eq(timeRestrictions.userId, userId));

    const notifications = await db
      .select({
        domain: timeNotifications.domain,
        thresholdSeconds: timeNotifications.thresholdSeconds,
        customMessage: timeNotifications.customMessage,
      })
      .from(timeNotifications)
      .where(eq(timeNotifications.userId, userId));

    const deferrals = await db
      .select({
        domain: blockDeferrals.domain,
        deferredUntil: blockDeferrals.deferredUntil,
      })
      .from(blockDeferrals)
      .where(eq(blockDeferrals.userId, userId));

    const [pomodoro] = await db
      .select()
      .from(pomodoroSettings)
      .where(eq(pomodoroSettings.userId, userId))
      .limit(1);

    const updatedAt = new Date().toISOString();

    return NextResponse.json({
      preferences,
      notificationMessage: notificationSetting?.globalMessage ?? null,
      blockedDomains: blocked.map((b) => b.domain),
      timeRestrictions: restrictions,
      timeNotifications: notifications,
      blockDeferrals: deferrals.map((d) => ({
        domain: d.domain,
        deferredUntil: d.deferredUntil,
      })),
      pomodoro: pomodoro ?? null,
      updatedAt,
    });
  } catch (error) {
    console.error('[settings] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch settings' },
      { status: 500 }
    );
  }
}
