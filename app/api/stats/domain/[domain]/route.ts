import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { requireAuth } from '@/lib/auth/middleware';
import { dailyActivity, trackedSites, siteCategories, activityIntervals, userPreferences } from '@/lib/db/schema';
import { eq, and, gte, lte, sql } from 'drizzle-orm';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ domain: string }> }
) {
  try {
    const authUser = await requireAuth(request.headers);
    const userId = authUser.userId;

    const { domain: domainParam } = await params;
    const domain = decodeURIComponent(domainParam);

    const { searchParams } = new URL(request.url);
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    const [site] = await db
      .select()
      .from(trackedSites)
      .where(
        and(
          eq(trackedSites.userId, userId),
          eq(trackedSites.domain, domain)
        )
      )
      .limit(1);

    if (!site) {
      return NextResponse.json(
        { error: 'Domain not found' },
        { status: 404 }
      );
    }

    const [category] = await db
      .select({ category: siteCategories.category })
      .from(siteCategories)
      .where(
        and(
          eq(siteCategories.userId, userId),
          eq(siteCategories.domain, domain)
        )
      )
      .limit(1);

    const lifetime = {
      totalSeconds: site.totalSeconds,
      totalVisits: site.totalVisits,
      firstSeen: site.firstSeen.toISOString(),
      lastSeen: site.lastSeen.toISOString(),
    };

    const [prefs] = await db.select().from(userPreferences).where(eq(userPreferences.userId, userId)).limit(1);
    const userTz = prefs?.timezone || 'UTC';

    let dailyData: Array<{ date: unknown; totalSeconds: unknown; totalVisits: unknown }> = [];
    let intervalsData: Array<{ startedAt: Date; endedAt: Date }> = [];

    if (from && to) {
      const fromDate = new Date(from);
      const toDate = new Date(to);
      if (to.length <= 10) toDate.setHours(23, 59, 59, 999);

      dailyData = await db
        .select({
          date: sql`DATE(${dailyActivity.date} AT TIME ZONE 'UTC' AT TIME ZONE ${userTz})`.as('date'),
          totalSeconds: sql`SUM(${dailyActivity.timeSeconds})`.as('total_seconds'),
          totalVisits: sql`SUM(${dailyActivity.visitCount})`.as('total_visits'),
        })
        .from(dailyActivity)
        .where(
          and(
            eq(dailyActivity.userId, userId),
            eq(dailyActivity.domain, domain),
            gte(dailyActivity.date, fromDate),
            lte(dailyActivity.date, toDate)
          )
        )
        .groupBy(sql`DATE(${dailyActivity.date} AT TIME ZONE 'UTC' AT TIME ZONE ${userTz})`)
        .orderBy(sql`DATE(${dailyActivity.date} AT TIME ZONE 'UTC' AT TIME ZONE ${userTz})`);

      intervalsData = await db
        .select({
          startedAt: activityIntervals.startedAt,
          endedAt: activityIntervals.endedAt,
        })
        .from(activityIntervals)
        .where(
          and(
            eq(activityIntervals.userId, userId),
            eq(activityIntervals.domain, domain),
            gte(activityIntervals.date, fromDate),
            lte(activityIntervals.date, toDate)
          )
        )
        .orderBy(activityIntervals.startedAt)
        .limit(1000);
    }

    const daily = dailyData.map(d => ({
      date: d.date instanceof Date ? d.date.toISOString().split('T')[0] : String(d.date),
      totalSeconds: Number(d.totalSeconds),
      totalVisits: Number(d.totalVisits),
    }));

    const intervals = intervalsData.map(i => ({
      startedAt: i.startedAt.toISOString(),
      endedAt: i.endedAt.toISOString(),
    }));

    return NextResponse.json({
      domain: site.domain,
      lifetime,
      category: category?.category || null,
      daily,
      intervals,
    });
  } catch (error) {
    console.error('[stats/domain] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch domain stats' },
      { status: 500 }
    );
  }
}
