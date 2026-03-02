import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { config } from '@/lib/config';
import { validators } from '@/lib/validators';
import { syncDevices } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { requireAuth } from '@/lib/auth/middleware';
import { syncRateLimit } from '@/lib/rate-limit';
import {
  registerDevice,
  upsertDailyActivity,
  updateTrackedSitesTotals,
  insertIntervals,
  upsertHourlyActivity,
  syncSettings,
  writeSyncLog,
} from '@/lib/sync/upsert';

export async function POST(request: Request) {
  const clientIp = request.headers.get('x-forwarded-for') || 'unknown';
  const rateLimitResult = syncRateLimit(clientIp);

  if (!rateLimitResult.success) {
    return NextResponse.json(
      { error: 'Rate limit exceeded', retryAfter: rateLimitResult.resetAt },
      { status: 429, headers: { 'Retry-After': String(rateLimitResult.resetAt) } }
    );
  }

  try {
    const authUser = await requireAuth(request.headers);
  } catch {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  const deviceIdHeader = request.headers.get('X-Device-Id');

  if (!deviceIdHeader) {
    return NextResponse.json(
      { error: 'Missing X-Device-Id header' },
      { status: 401 }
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

  const parsed = validators.sync.sync.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid request', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { deviceId, dailyActivity, intervals, pageVisits, settings } = parsed.data;

  if (deviceId !== deviceIdHeader) {
    return NextResponse.json(
      { error: 'Device ID mismatch' },
      { status: 401 }
    );
  }

  const [device] = await db
    .select({
      userId: syncDevices.userId,
      deviceName: syncDevices.deviceName,
      userAgent: syncDevices.userAgent,
    })
    .from(syncDevices)
    .where(eq(syncDevices.deviceId, deviceId))
    .limit(1);

  if (!device) {
    return NextResponse.json(
      { error: 'Device not registered' },
      { status: 401 }
    );
  }

  const userId = device.userId;
  let rowsUpserted = 0;
  let truncated = false;

  const limitedDailyActivity = dailyActivity?.slice(0, config.sync.maxDailyRows);
  const limitedIntervals = intervals?.slice(0, config.sync.maxIntervalRows);
  const limitedPageVisits = pageVisits?.slice(0, config.sync.maxIntervalRows);

  if (dailyActivity && dailyActivity.length > config.sync.maxDailyRows) {
    console.warn(
      `[sync] Truncating dailyActivity from ${dailyActivity.length} to ${config.sync.maxDailyRows} rows for device ${deviceId}`
    );
    truncated = true;
  }

  if (intervals && intervals.length > config.sync.maxIntervalRows) {
    console.warn(
      `[sync] Truncating intervals from ${intervals.length} to ${config.sync.maxIntervalRows} rows for device ${deviceId}`
    );
    truncated = true;
  }

  if (pageVisits && pageVisits.length > config.sync.maxIntervalRows) {
    console.warn(
      `[sync] Truncating pageVisits from ${pageVisits.length} to ${config.sync.maxIntervalRows} rows for device ${deviceId}`
    );
    truncated = true;
  }

  try {
    await registerDevice(
      userId,
      deviceId,
      device.deviceName ?? undefined,
      device.userAgent ?? undefined
    );

    if (limitedDailyActivity && limitedDailyActivity.length > 0) {
      const dailyCount = await upsertDailyActivity(userId, limitedDailyActivity);
      rowsUpserted += dailyCount;

      // Step 8: evaluateGoalsRealTime()
      if (config.features.goals) {
        const { evaluateGoals } = await import('@/lib/ai/evaluator');
        try {
          await evaluateGoals(userId, new Date());
        } catch (err) {
          console.error('[sync] evaluateGoals failed:', err);
        }
      }
    }

    await updateTrackedSitesTotals(userId);

    if (limitedIntervals && limitedIntervals.length > 0) {
      const intervalCount = await insertIntervals(userId, limitedIntervals);
      rowsUpserted += intervalCount;

      const uniqueDates = [...new Set(limitedIntervals.map((i: { date: Date }) => i.date))] as Date[];
      await upsertHourlyActivity(userId, uniqueDates);
    }

    // Step 10: checkFocusBlockStatus()
    try {
      const { focusBlocks } = await import('@/lib/db/schema');
      const { isNull, lte, gte, and } = await import('drizzle-orm');
      const now = new Date();
      await db.update(focusBlocks)
        .set({ actualStart: now })
        .where(and(
          eq(focusBlocks.userId, userId),
          isNull(focusBlocks.actualStart),
          lte(focusBlocks.scheduledStart, now),
          gte(focusBlocks.scheduledEnd, now)
        ));
    } catch (err) {
      console.error('[sync] checkFocusBlockStatus failed:', err);
    }

    // Step 11: page_visits (Phase 3)
    if (config.features.pageLevelTracking && limitedPageVisits && limitedPageVisits.length > 0) {
      const { insertPageVisits } = await import('@/lib/sync/upsert');
      const pageVisitCount = await insertPageVisits(userId, limitedPageVisits);
      rowsUpserted += pageVisitCount;
    }

    if (settings) {
      const settingsInput: Parameters<typeof syncSettings>[1] = {};

      if (settings.preferences) {
        settingsInput.preferences = settings.preferences;
      }

      if (settings.blocked) {
        settingsInput.blockedDomains = settings.blocked.map((b: { domain: string }) => b.domain);
      }

      if (settings.restrictions) {
        settingsInput.timeRestrictions = settings.restrictions.map((r: { domain: string; limitSeconds: number }) => ({
          domain: r.domain,
          limitSeconds: r.limitSeconds,
        }));
      }

      if (settings.notifications) {
        settingsInput.timeNotifications = settings.notifications.map((n: { domain: string; thresholdSeconds: number; customMessage?: string }) => ({
          domain: n.domain,
          thresholdSeconds: n.thresholdSeconds,
          customMessage: n.customMessage,
        }));
      }

      if (settings.deferrals) {
        settingsInput.blockDeferrals = settings.deferrals.map((d: { domain: string; deferredUntil: Date }) => ({
          domain: d.domain,
          deferredUntil: d.deferredUntil,
        }));
      }

      if (settings.pomodoro) {
        settingsInput.pomodoro = settings.pomodoro;
      }

      await syncSettings(userId, settingsInput);
    }

    await writeSyncLog(userId, {
      deviceId,
      status: 'success',
      rows: rowsUpserted,
    });

    let suggestionGenerated = false;
    if (config.features.aiSuggestions) {
      try {
        const { buildContext, evaluate } = await import('@/lib/ai/rules');
        const { aiSuggestions } = await import('@/lib/db/schema');

        const triggerDomain = (limitedDailyActivity && limitedDailyActivity.length > 0)
          ? limitedDailyActivity[0].domain
          : undefined;

        // Step 9: triggerRuleEngine()
        const aiCtx = await buildContext(userId, triggerDomain);
        const suggestion = await evaluate(aiCtx);
        if (suggestion) {
          await db.insert(aiSuggestions).values({
            userId,
            ...suggestion,
            status: 'pending'
          });
          suggestionGenerated = true;
        }
      } catch (err) {
        console.error('[sync] AI evaluation failed:', err);
      }
    }

    return NextResponse.json({
      ok: true,
      rowsUpserted,
      truncated,
      suggestionGenerated,
      serverTime: new Date().toISOString(),
    });
  } catch (error) {
    await writeSyncLog(userId, {
      deviceId,
      status: 'error',
      error: error instanceof Error ? error.message : 'Unknown error',
    });

    console.error('[sync] Error:', error);
    return NextResponse.json(
      { error: 'Sync failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
