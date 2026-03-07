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
  focusBlocks,
  sessionIntents,
} from '@/lib/db/schema';
import { eq, and, lte, gte, isNull } from 'drizzle-orm';
import { transformSettingsInput } from '@/lib/sync/transform';
import { syncSettings } from '@/lib/sync/upsert';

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

    const [activeFocusBlock] = await db
      .select({
        id: focusBlocks.id,
        userId: focusBlocks.userId,
        label: focusBlocks.label,
        scheduledStart: focusBlocks.scheduledStart,
        scheduledEnd: focusBlocks.scheduledEnd,
        actualStart: focusBlocks.actualStart,
        actualEnd: focusBlocks.actualEnd,
        recurrence: focusBlocks.recurrence,
        recurrenceDayOfWeek: focusBlocks.recurrenceDayOfWeek,
        blockedCategories: focusBlocks.blockedCategories,
        blockedDomains: focusBlocks.blockedDomains,
        adherenceScore: focusBlocks.adherenceScore,
        distractionSeconds: focusBlocks.distractionSeconds,
        createdAt: focusBlocks.createdAt,
        enabled: focusBlocks.enabled,
        intentText: sessionIntents.intentText,
      })
      .from(focusBlocks)
      .leftJoin(sessionIntents, eq(focusBlocks.id, sessionIntents.focusBlockId))
      .where(
        and(
          eq(focusBlocks.userId, userId),
          lte(focusBlocks.scheduledStart, new Date()),
          gte(focusBlocks.scheduledEnd, new Date()),
          isNull(focusBlocks.actualEnd)
        )
      )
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
      activeFocusBlock: activeFocusBlock ?? null,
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

export async function PATCH(request: Request) {
  try {
    const authUser = await requireAuth(request.headers);
    const userId = authUser.userId;

    const body = await request.json();
    const transformed = transformSettingsInput(body);
    await syncSettings(userId, transformed);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[settings] PATCH error:', error);
    return NextResponse.json(
      { error: 'Failed to update settings' },
      { status: 500 }
    );
  }
}
