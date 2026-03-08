import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { config } from '@/lib/config';
import { validators } from '@/lib/validators';
import { syncDevices, trackedSites } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import {
  registerDevice,
  upsertDailyActivity,
  updateTrackedSitesTotals,
  insertIntervals,
  upsertHourlyActivity,
  syncSettings,
  writeSyncLog,
} from '@/lib/sync/upsert';
import { cleanDomain } from '@/lib/utils/domain';
import { requireAuth } from '@/lib/auth/middleware';

export async function POST(request: Request) {
  const deviceIdHeader = request.headers.get('X-Device-Id');

  if (!deviceIdHeader) {
    return NextResponse.json(
      { error: 'Missing X-Device-Id header' },
      { status: 401 }
    );
  }

  const body = await request.json();
  const parsed = validators.sync.syncMigrate.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid request', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { deviceId, dailyActivity, intervals, settings, trackedSites: trackedSitesData } = parsed.data;

  if (deviceId !== deviceIdHeader) {
    return NextResponse.json(
      { error: 'Device ID mismatch' },
      { status: 401 }
    );
  }

  let userId: string;

  const [existingDevice] = await db
    .select({
      userId: syncDevices.userId,
      deviceName: syncDevices.deviceName,
      userAgent: syncDevices.userAgent,
    })
    .from(syncDevices)
    .where(eq(syncDevices.deviceId, deviceId))
    .limit(1);

  if (existingDevice) {
    userId = existingDevice.userId;
  } else {
    const authUser = await requireAuth(request.headers);
    userId = authUser.userId;

    await db
      .insert(syncDevices)
      .values({
        userId,
        deviceId,
        deviceName: null,
        userAgent: null,
      })
      .onConflictDoNothing();
  }
  let rowsUpserted = 0;

  const limitedDailyActivity = dailyActivity?.slice(0, config.sync.maxDailyRows);
  const limitedIntervals = intervals?.slice(0, config.sync.maxIntervalRows);

  if (dailyActivity && dailyActivity.length > config.sync.maxDailyRows) {
    console.warn(
      `[sync/migrate] Truncating dailyActivity from ${dailyActivity.length} to ${config.sync.maxDailyRows} rows for device ${deviceId}`
    );
  }

  if (intervals && intervals.length > config.sync.maxIntervalRows) {
    console.warn(
      `[sync/migrate] Truncating intervals from ${intervals.length} to ${config.sync.maxIntervalRows} rows for device ${deviceId}`
    );
  }

  try {
    await registerDevice(
      userId,
      deviceId,
      existingDevice?.deviceName ?? undefined,
      existingDevice?.userAgent ?? undefined
    );

    if (limitedDailyActivity && limitedDailyActivity.length > 0) {
      const dailyCount = await upsertDailyActivity(userId, limitedDailyActivity);
      rowsUpserted += dailyCount;
    }

    if (trackedSitesData && trackedSitesData.length > 0) {
      for (const site of trackedSitesData) {
        await db
          .insert(trackedSites)
          .values({
            userId,
            domain: cleanDomain(site.domain),
            faviconUrl: site.faviconUrl ?? null,
            totalSeconds: site.totalSeconds ?? 0,
            totalVisits: site.totalVisits ?? 0,
            firstSeen: site.firstSeen,
            lastSeen: site.lastSeen,
          })
          .onConflictDoNothing({
            target: [trackedSites.userId, trackedSites.domain],
          });
      }
      rowsUpserted += trackedSitesData.length;
    } else {
      await updateTrackedSitesTotals(userId);
    }

    if (limitedIntervals && limitedIntervals.length > 0) {
      const intervalCount = await insertIntervals(userId, limitedIntervals);
      rowsUpserted += intervalCount;

      const uniqueDates = Array.from(new Set(limitedIntervals.map((i: { date: Date }) => i.date))) as Date[];
      await upsertHourlyActivity(userId, uniqueDates);
    }

    if (settings) {
      const settingsInput: Parameters<typeof syncSettings>[1] = {};

      if (settings.preferences) {
        const prefs = settings.preferences;
        const filtered: typeof settingsInput.preferences = {};
        for (const [key, value] of Object.entries(prefs)) {
          if (value !== null) {
            (filtered as Record<string, unknown>)[key] = value;
          }
        }
        settingsInput.preferences = filtered;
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
      serverTime: new Date().toISOString(),
    }, { status: 201 });
  } catch (error) {
    await writeSyncLog(userId, {
      deviceId,
      status: 'error',
      error: error instanceof Error ? error.message : 'Unknown error',
    });

    return NextResponse.json(
      { error: 'Migration failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
