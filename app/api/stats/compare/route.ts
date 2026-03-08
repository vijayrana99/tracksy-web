import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { requireAuth } from '@/lib/auth/middleware';
import { dailyActivity, userPreferences } from '@/lib/db/schema';
import { eq, and, gte, lte, sql } from 'drizzle-orm';

export async function GET(request: Request) {
  try {
    const authUser = await requireAuth(request.headers);
    const userId = authUser.userId;

    const { searchParams } = new URL(request.url);
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    const prevFrom = searchParams.get('prevFrom');
    const prevTo = searchParams.get('prevTo');

    if (!from || !to || !prevFrom || !prevTo) {
      return NextResponse.json(
        { error: 'Missing required query parameters: from, to, prevFrom, prevTo' },
        { status: 400 }
      );
    }

    const fromDate = new Date(from);
    const toDate = new Date(to);
    if (to.length <= 10) toDate.setHours(23, 59, 59, 999);
    const prevFromDate = new Date(prevFrom);
    const prevToDate = new Date(prevTo);
    if (prevTo.length <= 10) prevToDate.setHours(23, 59, 59, 999);

    const [current] = await db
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

    const [previous] = await db
      .select({
        totalSeconds: sql`COALESCE(SUM(${dailyActivity.timeSeconds}), 0)`.as('total_seconds'),
        totalVisits: sql`COALESCE(SUM(${dailyActivity.visitCount}), 0)`.as('total_visits'),
      })
      .from(dailyActivity)
      .where(
        and(
          eq(dailyActivity.userId, userId),
          gte(dailyActivity.date, prevFromDate),
          lte(dailyActivity.date, prevToDate)
        )
      );

    const currentSeconds = Number(current?.totalSeconds) || 0;
    const previousSeconds = Number(previous?.totalSeconds) || 0;
    const currentVisits = Number(current?.totalVisits) || 0;
    const previousVisits = Number(previous?.totalVisits) || 0;

    const calcDelta = (curr: number, prev: number) => {
      if (prev === 0) return curr > 0 ? 100 : 0;
      return ((curr - prev) / prev) * 100;
    };

    return NextResponse.json({
      current: {
        totalSeconds: currentSeconds,
        totalVisits: currentVisits,
      },
      previous: {
        totalSeconds: previousSeconds,
        totalVisits: previousVisits,
      },
      delta: {
        totalSeconds: currentSeconds - previousSeconds,
        totalSecondsPercent: calcDelta(currentSeconds, previousSeconds),
        totalVisits: currentVisits - previousVisits,
        totalVisitsPercent: calcDelta(currentVisits, previousVisits),
      },
    });
  } catch (error) {
    console.error('[stats/compare] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch comparison stats' },
      { status: 500 }
    );
  }
}
