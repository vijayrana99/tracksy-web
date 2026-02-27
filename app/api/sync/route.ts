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

  const { deviceId, dailyActivity, intervals, settings } = parsed.data;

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
    }

    await updateTrackedSitesTotals(userId);

    if (limitedIntervals && limitedIntervals.length > 0) {
      const intervalCount = await insertIntervals(userId, limitedIntervals);
      rowsUpserted += intervalCount;

      const uniqueDates = [...new Set(limitedIntervals.map((i: { date: Date }) => i.date))] as Date[];
      await upsertHourlyActivity(userId, uniqueDates);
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

    return NextResponse.json({
      ok: true,
      rowsUpserted,
      truncated,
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
