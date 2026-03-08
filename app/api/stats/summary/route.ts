import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { requireAuth } from '@/lib/auth/middleware';
import { dailyActivity, trackedSites, users, userPreferences } from '@/lib/db/schema';
import { eq, and, gte, lte, sql, desc } from 'drizzle-orm';
import { getCategoryForDomain } from '@/lib/utils/categories';

export async function GET(request: Request) {
  try {
    const authUser = await requireAuth(request.headers);
    const userId = authUser.userId;

    const { searchParams } = new URL(request.url);
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    if (!from || !to) {
      return NextResponse.json(
        { error: 'Missing from or to query parameters' },
        { status: 400 }
      );
    }

    const [prefs] = await db.select().from(userPreferences).where(eq(userPreferences.userId, userId)).limit(1);
    const userTz = prefs?.timezone || 'UTC';

    const fromDate = new Date(from);
    const toDate = new Date(to);
    if (to.length <= 10) toDate.setHours(23, 59, 59, 999);

    const [totals] = await db
      .select({
        totalSeconds: sql`COALESCE(SUM(${dailyActivity.timeSeconds}), 0)`.as('total_seconds'),
        totalVisits: sql`COALESCE(SUM(${dailyActivity.visitCount}), 0)`.as('total_visits'),
      })
      .from(dailyActivity)
      .where(
        and(
          eq(dailyActivity.userId, userId),
          gte(dailyActivity.date, fromDate),
          lte(dailyActivity.date, toDate)
        )
      );

    const uniqueDomains = await db
      .select({ domain: dailyActivity.domain })
      .from(dailyActivity)
      .where(
        and(
          eq(dailyActivity.userId, userId),
          gte(dailyActivity.date, fromDate),
          lte(dailyActivity.date, toDate)
        )
      );
    const uniqueSites = new Set(uniqueDomains.map(d => d.domain)).size;

    const tzDate = sql`DATE(${dailyActivity.date} AT TIME ZONE 'UTC' AT TIME ZONE ${userTz})`;
    const dailyTotalsRaw = await db
      .select({
        date: tzDate,
        domain: dailyActivity.domain,
        timeSeconds: dailyActivity.timeSeconds,
        visitCount: dailyActivity.visitCount,
      })
      .from(dailyActivity)
      .where(
        and(
          eq(dailyActivity.userId, userId),
          gte(dailyActivity.date, fromDate),
          lte(dailyActivity.date, toDate)
        )
      );

    const dailyMap = new Map<string, { totalSeconds: number; focusSeconds: number; distractionSeconds: number; visitCount: number }>();
    dailyTotalsRaw.forEach(row => {
      const d = row.date instanceof Date ? row.date.toISOString().split('T')[0] : String(row.date);
      if (!dailyMap.has(d)) dailyMap.set(d, { totalSeconds: 0, focusSeconds: 0, distractionSeconds: 0, visitCount: 0 });
      const stats = dailyMap.get(d)!;

      const category = getCategoryForDomain(row.domain || '');
      const seconds = Number(row.timeSeconds) || 0;

      stats.totalSeconds += seconds;
      stats.visitCount += Number(row.visitCount) || 0;

      if (category === 'Work' || category === 'Education') {
        stats.focusSeconds += seconds;
      } else if (category === 'Entertainment' || category === 'Social') {
        stats.distractionSeconds += seconds;
      }
    });

    const dailyTotals = Array.from(dailyMap.entries())
      .map(([date, stats]) => ({ date, ...stats }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const totalFocusSeconds = dailyTotals.reduce((sum, d) => sum + d.focusSeconds, 0);

    const topSites = await db
      .select({
        domain: dailyActivity.domain,
        totalSeconds: sql`SUM(${dailyActivity.timeSeconds})`.as('total_seconds'),
        totalVisits: sql`SUM(${dailyActivity.visitCount})`.as('total_visits'),
      })
      .from(dailyActivity)
      .where(
        and(
          eq(dailyActivity.userId, userId),
          gte(dailyActivity.date, fromDate),
          lte(dailyActivity.date, toDate)
        )
      )
      .groupBy(dailyActivity.domain)
      .orderBy(desc(sql`SUM(${dailyActivity.timeSeconds})`))
      .limit(10);

    return NextResponse.json({
      totalSeconds: Number(totals.totalSeconds) || 0,
      focusSeconds: totalFocusSeconds,
      totalVisits: Number(totals.totalVisits) || 0,
      uniqueSites,
      dailyTotals: dailyTotals.map(d => ({
        date: d.date,
        totalSeconds: d.totalSeconds,
        focusSeconds: d.focusSeconds,
        distractionSeconds: d.distractionSeconds,
        visitCount: d.visitCount,
      })),
      topSites: topSites.map(s => ({
        domain: s.domain,
        totalSeconds: Number(s.totalSeconds),
        totalVisits: Number(s.totalVisits),
      })),
    });
  } catch (error) {
    console.error('[stats/summary] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch stats summary' },
      { status: 500 }
    );
  }
}
