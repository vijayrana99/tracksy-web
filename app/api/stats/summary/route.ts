import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { requireAuth } from '@/lib/auth/middleware';
import { dailyActivity, trackedSites, users } from '@/lib/db/schema';
import { eq, and, gte, lte, sql, desc } from 'drizzle-orm';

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

    const fromDate = new Date(from);
    const toDate = new Date(to);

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

    const dailyTotals = await db
      .select({
        date: sql`DATE(${dailyActivity.date})`.as('date'),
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
      .groupBy(sql`DATE(${dailyActivity.date})`)
      .orderBy(sql`DATE(${dailyActivity.date})`);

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
      totalVisits: Number(totals.totalVisits) || 0,
      uniqueSites,
      dailyTotals: dailyTotals.map(d => ({
        date: d.date instanceof Date ? d.date.toISOString().split('T')[0] : d.date,
        totalSeconds: Number(d.totalSeconds),
        totalVisits: Number(d.totalVisits),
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
