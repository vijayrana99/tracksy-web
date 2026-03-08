import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { requireAuth } from '@/lib/auth/middleware';
import { dailyActivity, siteCategories, userPreferences } from '@/lib/db/schema';
import { and, eq, gte, lte, sql, asc } from 'drizzle-orm';

export async function GET(request: Request) {
  try {
    const authUser = await requireAuth(request.headers);
    const userId = authUser.userId;

    const { searchParams } = new URL(request.url);
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    if (!from || !to) {
      return NextResponse.json({ error: 'from and to are required' }, { status: 400 });
    }

    const [prefs] = await db.select().from(userPreferences).where(eq(userPreferences.userId, userId)).limit(1);
    const userTz = prefs?.timezone || 'UTC';

    const fromDate = new Date(from);
    const toDate = new Date(to);
    if (to.length <= 10) toDate.setHours(23, 59, 59, 999);

    const result = await db
      .select({
        dayOfWeek: sql`EXTRACT(DOW FROM (${dailyActivity.date} AT TIME ZONE 'UTC' AT TIME ZONE ${userTz}))::integer`.as('day_of_week'),
        totalSeconds: sql`SUM(${dailyActivity.timeSeconds})`.as('total_seconds'),
        productiveSeconds: sql`SUM(CASE WHEN COALESCE(${siteCategories.category}, 'Other') IN ('Work', 'Education') THEN ${dailyActivity.timeSeconds} ELSE 0 END)`.as('productive_seconds'),
        sampleCount: sql`COUNT(*)`.as('sample_count'),
      })
      .from(dailyActivity)
      .leftJoin(
        siteCategories,
        and(
          eq(siteCategories.userId, userId),
          eq(siteCategories.domain, dailyActivity.domain)
        )
      )
      .where(
        and(
          eq(dailyActivity.userId, userId),
          gte(dailyActivity.date, fromDate),
          lte(dailyActivity.date, toDate)
        )
      )
      .groupBy(sql`EXTRACT(DOW FROM (${dailyActivity.date} AT TIME ZONE 'UTC' AT TIME ZONE ${userTz}))`)
      .orderBy(sql`EXTRACT(DOW FROM (${dailyActivity.date} AT TIME ZONE 'UTC' AT TIME ZONE ${userTz}))`);

    const byDow = new Map(result.map(r => [Number(r.dayOfWeek), r]));
    const byDayOfWeek = Array.from({ length: 7 }, (_, i) => {
      const row = byDow.get(i);
      return {
        dayOfWeek: i,
        avgTotalSeconds: row ? Math.round(Number(row.totalSeconds) / Math.max(1, Number(row.sampleCount))) : 0,
        avgProductiveSeconds: row ? Math.round(Number(row.productiveSeconds) / Math.max(1, Number(row.sampleCount))) : 0,
        sampleCount: row ? Number(row.sampleCount) : 0,
      };
    });

    return NextResponse.json({ byDayOfWeek });
  } catch (error) {
    console.error('[stats/weekly-rhythm] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch weekly rhythm stats' },
      { status: 500 }
    );
  }
}
