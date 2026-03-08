import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { requireAuth } from '@/lib/auth/middleware';
import { dailyActivity, userPreferences } from '@/lib/db/schema';
import { eq, and, gte, lte, sql } from 'drizzle-orm';
import { getCategoryForDomain } from '@/lib/utils/categories';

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

    const [current, currentRaw] = await Promise.all([
      db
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
        ),
      db
        .select({ domain: dailyActivity.domain, timeSeconds: dailyActivity.timeSeconds })
        .from(dailyActivity)
        .where(
          and(
            eq(dailyActivity.userId, userId),
            gte(dailyActivity.date, fromDate),
            lte(dailyActivity.date, toDate)
          )
        ),
    ]);

    const [previous, previousRaw] = await Promise.all([
      db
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
        ),
      db
        .select({ domain: dailyActivity.domain, timeSeconds: dailyActivity.timeSeconds })
        .from(dailyActivity)
        .where(
          and(
            eq(dailyActivity.userId, userId),
            gte(dailyActivity.date, prevFromDate),
            lte(dailyActivity.date, prevToDate)
          )
        ),
    ]);

    const calcFocusSeconds = (rows: { domain: string | null; timeSeconds: number | null }[]) => {
      return rows.reduce((sum, row) => {
        const category = getCategoryForDomain(row.domain || '');
        if (category === 'Work' || category === 'Education') {
          return sum + (Number(row.timeSeconds) || 0);
        }
        return sum;
      }, 0);
    };

    const currentSeconds = Number(current?.[0]?.totalSeconds) || 0;
    const previousSeconds = Number(previous?.[0]?.totalSeconds) || 0;
    const currentVisits = Number(current?.[0]?.totalVisits) || 0;
    const previousVisits = Number(previous?.[0]?.totalVisits) || 0;
    const currentFocusSeconds = calcFocusSeconds(currentRaw || []);
    const previousFocusSeconds = calcFocusSeconds(previousRaw || []);

    const calcDelta = (curr: number, prev: number) => {
      if (prev === 0) return curr > 0 ? 100 : 0;
      return ((curr - prev) / prev) * 100;
    };

    return NextResponse.json({
      current: {
        totalSeconds: currentSeconds,
        totalVisits: currentVisits,
        focusSeconds: currentFocusSeconds,
      },
      previous: {
        totalSeconds: previousSeconds,
        totalVisits: previousVisits,
        focusSeconds: previousFocusSeconds,
      },
      delta: {
        totalSeconds: currentSeconds - previousSeconds,
        totalSecondsPercent: calcDelta(currentSeconds, previousSeconds),
        totalVisits: currentVisits - previousVisits,
        totalVisitsPercent: calcDelta(currentVisits, previousVisits),
        focusSeconds: currentFocusSeconds - previousFocusSeconds,
        focusSecondsPercent: calcDelta(currentFocusSeconds, previousFocusSeconds),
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
