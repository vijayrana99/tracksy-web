import { sql, eq, and, desc } from 'drizzle-orm';
import { db } from '@/lib/db/client';
import {
  users,
  syncDevices,
  dailyActivity,
  trackedSites,
  activityIntervals,
  hourlyActivity,
  blockedDomains,
  timeRestrictions,
  timeNotifications,
  blockDeferrals,
  userPreferences,
  pomodoroSettings,
  notificationSettings,
  syncLog,
  pageVisits,
} from '@/lib/db/schema';
import { cleanDomain } from '@/lib/utils/domain';

export async function registerDevice(
  userId: string,
  deviceId: string,
  deviceName?: string,
  userAgent?: string
): Promise<void> {
  await db
    .insert(syncDevices)
    .values({
      userId,
      deviceId,
      deviceName,
      userAgent,
      lastSeen: new Date(),
    })
    .onConflictDoUpdate({
      target: [syncDevices.userId, syncDevices.deviceId],
      set: {
        deviceName: deviceName ?? null,
        userAgent: userAgent ?? null,
        lastSeen: new Date(),
      },
    });
}

interface DailyActivityRow {
  domain: string;
  date: Date;
  timeSeconds: number;
  visitCount: number;
}

const BATCH_SIZE = 100

export async function upsertDailyActivity(
  userId: string,
  rows: DailyActivityRow[]
): Promise<number> {
  if (rows.length === 0) return 0;

  const cleanedRows = rows.map((row) => ({
    ...row,
    domain: cleanDomain(row.domain),
  }));

  const deduplicated = new Map<string, DailyActivityRow>();
  for (const row of cleanedRows) {
    const key = `${row.domain}-${row.date}`;
    const existing = deduplicated.get(key);
    if (existing) {
      existing.timeSeconds = Math.max(existing.timeSeconds, row.timeSeconds);
      existing.visitCount = Math.max(existing.visitCount, row.visitCount);
    } else {
      deduplicated.set(key, { ...row });
    }
  }

  const uniqueRows = Array.from(deduplicated.values());

  for (let i = 0; i < uniqueRows.length; i += BATCH_SIZE) {
    const batch = uniqueRows.slice(i, i + BATCH_SIZE);
    await db.insert(dailyActivity).values(
      batch.map((row) => ({
        userId,
        domain: row.domain,
        date: row.date,
        timeSeconds: row.timeSeconds,
        visitCount: row.visitCount,
      }))
    ).onConflictDoUpdate({
      target: [dailyActivity.userId, dailyActivity.domain, dailyActivity.date],
      set: {
        timeSeconds: sql`GREATEST(${dailyActivity.timeSeconds}, EXCLUDED.time_seconds)`,
        visitCount: sql`GREATEST(${dailyActivity.visitCount}, EXCLUDED.visit_count)`,
        updatedAt: new Date(),
      },
    });
  }

  return uniqueRows.length;
}

export async function updateTrackedSitesTotals(userId: string): Promise<void> {
  const aggregates = await db
    .select({
      domain: dailyActivity.domain,
      totalSeconds: sql<number>`SUM(${dailyActivity.timeSeconds})`,
      totalVisits: sql<number>`SUM(${dailyActivity.visitCount})`,
      firstSeen: sql<Date>`MIN(${dailyActivity.date})`,
      lastSeen: sql<Date>`MAX(${dailyActivity.date})`,
    })
    .from(dailyActivity)
    .where(eq(dailyActivity.userId, userId))
    .groupBy(dailyActivity.domain);

  for (let i = 0; i < aggregates.length; i += BATCH_SIZE) {
    const batch = aggregates.slice(i, i + BATCH_SIZE);
    await db.insert(trackedSites).values(
      batch.map((site) => ({
        userId,
        domain: site.domain,
        totalSeconds: Number(site.totalSeconds),
        totalVisits: Number(site.totalVisits),
        firstSeen: new Date(site.firstSeen),
        lastSeen: new Date(site.lastSeen),
      }))
    ).onConflictDoUpdate({
      target: [trackedSites.userId, trackedSites.domain],
      set: {
        totalSeconds: sql`EXCLUDED.total_seconds`,
        totalVisits: sql`EXCLUDED.total_visits`,
        lastSeen: sql`EXCLUDED.last_seen`,
        updatedAt: new Date(),
      },
    });
  }
}

interface IntervalRow {
  domain: string;
  date: Date;
  startedAt: Date;
  endedAt: Date;
}

export async function insertIntervals(
  userId: string,
  rows: IntervalRow[]
): Promise<number> {
  if (rows.length === 0) return 0;

  const cleanedRows = rows.map((row) => ({
    ...row,
    domain: cleanDomain(row.domain),
  }));

  await db.insert(activityIntervals).values(
    cleanedRows.map((row) => ({
      userId,
      domain: row.domain,
      date: row.date,
      startedAt: row.startedAt,
      endedAt: row.endedAt,
    }))
  );

  return cleanedRows.length;
}

export async function upsertHourlyActivity(
  userId: string,
  dates: Date[]
): Promise<void> {
  if (dates.length === 0) return;

  for (const date of dates) {
    const dateStart = new Date(date);
    dateStart.setUTCHours(0, 0, 0, 0);

    const intervals = await db
      .select()
      .from(activityIntervals)
      .where(
        and(
          eq(activityIntervals.userId, userId),
          eq(activityIntervals.date, dateStart)
        )
      )
      .orderBy(desc(activityIntervals.startedAt));

    const hourlyMap = new Map<
      string,
      { domain: string; hour: number; timeSeconds: number; sessionCount: number }
    >();

    for (const interval of intervals) {
      const hour = interval.startedAt.getUTCHours();
      const key = `${interval.domain}-${hour}`;
      const duration =
        (interval.endedAt.getTime() - interval.startedAt.getTime()) / 1000;

      if (duration <= 0) continue;

      const existing = hourlyMap.get(key);
      if (existing) {
        existing.timeSeconds += duration;
        existing.sessionCount += 1;
      } else {
        hourlyMap.set(key, {
          domain: interval.domain,
          hour,
          timeSeconds: duration,
          sessionCount: 1,
        });
      }
    }

    const hourlyValues = Array.from(hourlyMap.values());

    for (let i = 0; i < hourlyValues.length; i += BATCH_SIZE) {
      const batch = hourlyValues.slice(i, i + BATCH_SIZE);
      await db.insert(hourlyActivity).values(
        batch.map((value) => ({
          userId,
          domain: value.domain,
          date: dateStart,
          hour: value.hour,
          timeSeconds: value.timeSeconds,
          sessionCount: value.sessionCount,
        }))
      ).onConflictDoUpdate({
        target: [
          hourlyActivity.userId,
          hourlyActivity.domain,
          hourlyActivity.date,
          hourlyActivity.hour,
        ],
        set: {
          timeSeconds: sql`GREATEST(${hourlyActivity.timeSeconds}, EXCLUDED.time_seconds)`,
          sessionCount: sql`${hourlyActivity.sessionCount} + EXCLUDED.session_count`,
          updatedAt: new Date(),
        },
      });
    }
  }
}

interface SyncSettingsInput {
  blockedDomains?: string[];
  timeRestrictions?: Array<{ domain: string; limitSeconds: number }>;
  timeNotifications?: Array<{
    domain: string;
    thresholdSeconds: number;
    customMessage?: string;
  }>;
  blockDeferrals?: Array<{ domain: string; deferredUntil: Date }>;
  preferences?: {
    nightMode?: boolean;
    viewTimeInBadge?: boolean;
    inactivityIntervalS?: number;
    dailyNotificationEnabled?: boolean;
    dailyNotificationTimeMs?: number;
    allowBlockDeferral?: boolean;
    showChangelog?: boolean;
    installDate?: Date;
    timezone?: string;
    aiSuggestionsEnabled?: boolean;
    suggestionAggressiveness?: number;
    maxNudgesPerDay?: number;
    quietHoursStart?: string;
    quietHoursEnd?: string;
    preferredChannel?: string;
    wellbeingEnabled?: boolean;
    shareAnonymisedData?: boolean;
    goalsDashboardVisible?: boolean;
    pageLevelTrackingEnabled?: boolean;
  };
  pomodoro?: {
    isEnabled?: boolean;
    workSeconds?: number;
    restSeconds?: number;
    frequency?: number;
    soundAfterWork?: boolean;
    soundAfterRest?: boolean;
    soundAfterFinish?: boolean;
  };
  notifications?: {
    globalMessage?: string;
  };
}

export async function syncSettings(
  userId: string,
  settings: SyncSettingsInput
): Promise<void> {
  if (settings.blockedDomains) {
    await db.delete(blockedDomains).where(eq(blockedDomains.userId, userId));
    if (settings.blockedDomains.length > 0) {
      await db.insert(blockedDomains).values(
        settings.blockedDomains.map((domain) => ({
          userId,
          domain: cleanDomain(domain),
        }))
      );
    }
  }

  if (settings.timeRestrictions) {
    await db.delete(timeRestrictions).where(eq(timeRestrictions.userId, userId));
    if (settings.timeRestrictions.length > 0) {
      await db.insert(timeRestrictions).values(
        settings.timeRestrictions.map((r) => ({
          userId,
          domain: cleanDomain(r.domain),
          limitSeconds: r.limitSeconds,
        }))
      );
    }
  }

  if (settings.timeNotifications) {
    await db.delete(timeNotifications).where(eq(timeNotifications.userId, userId));
    if (settings.timeNotifications.length > 0) {
      await db.insert(timeNotifications).values(
        settings.timeNotifications.map((n) => ({
          userId,
          domain: cleanDomain(n.domain),
          thresholdSeconds: n.thresholdSeconds,
          customMessage: n.customMessage ?? null,
        }))
      );
    }
  }

  if (settings.blockDeferrals) {
    await db.delete(blockDeferrals).where(eq(blockDeferrals.userId, userId));
    if (settings.blockDeferrals.length > 0) {
      await db.insert(blockDeferrals).values(
        settings.blockDeferrals.map((d) => ({
          userId,
          domain: cleanDomain(d.domain),
          deferredUntil: d.deferredUntil,
        }))
      );
    }
  }

  if (settings.preferences) {
    await db
      .insert(userPreferences)
      .values({
        userId,
        ...settings.preferences,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: userPreferences.userId,
        set: {
          ...settings.preferences,
          updatedAt: new Date(),
        },
      });
  }

  if (settings.pomodoro) {
    await db
      .insert(pomodoroSettings)
      .values({
        userId,
        ...settings.pomodoro,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: pomodoroSettings.userId,
        set: {
          ...settings.pomodoro,
          updatedAt: new Date(),
        },
      });
  }

  if (settings.notifications) {
    await db
      .insert(notificationSettings)
      .values({
        userId,
        ...settings.notifications,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: notificationSettings.userId,
        set: {
          ...settings.notifications,
          updatedAt: new Date(),
        },
      });
  }
}

interface SyncLogInput {
  deviceId: string;
  status: 'success' | 'error' | 'partial';
  rows?: number;
  payloadBytes?: number;
  error?: string;
}

export async function writeSyncLog(
  userId: string,
  { deviceId, status, rows, payloadBytes, error }: SyncLogInput
): Promise<void> {
  await db.insert(syncLog).values({
    userId,
    deviceId,
    syncedAt: new Date(),
    status,
    rowsUpserted: rows ?? 0,
    payloadBytes: payloadBytes ?? null,
    errorMessage: error ?? null,
  });
}

interface PageVisitRow {
  domain: string;
  pageCategory: string;
  classifierConfidence: number;
  timeSeconds: number;
  visitedDate: Date;
}

export async function insertPageVisits(
  userId: string,
  rows: PageVisitRow[]
): Promise<number> {
  if (rows.length === 0) return 0;

  const cleanedRows = rows.map((row) => ({
    ...row,
    domain: cleanDomain(row.domain),
  }));

  for (let i = 0; i < cleanedRows.length; i += BATCH_SIZE) {
    const batch = cleanedRows.slice(i, i + BATCH_SIZE);
    await db.insert(pageVisits).values(
      batch.map((row) => ({
        userId,
        domain: row.domain,
        pageCategory: row.pageCategory,
        classifierConfidence: row.classifierConfidence,
        timeSeconds: row.timeSeconds,
        visitedDate: row.visitedDate,
      }))
    );
  }

  return cleanedRows.length;
}

