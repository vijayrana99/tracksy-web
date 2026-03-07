import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { requireAuth } from '@/lib/auth/middleware';
import { dailyActivity, activityIntervals, siteCategories, trackedSites } from '@/lib/db/schema';
import { eq, and, gte, lte, sql, desc, asc } from 'drizzle-orm';
import { cleanDomain } from '@/lib/utils/domain';
import { getCategoryForDomain } from '@/lib/utils/categories';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ domain: string }> }
) {
  try {
    const authUser = await requireAuth(request.headers);
    const userId = authUser.userId;

    const { searchParams } = new URL(request.url);
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    const { domain: rawDomain } = await params;
    const domain = cleanDomain(rawDomain);

    if (!from || !to) {
      return NextResponse.json({ error: 'from and to are required' }, { status: 400 });
    }
    if (!domain) {
      return NextResponse.json({ error: 'Invalid domain' }, { status: 400 });
    }

    const fromDate = new Date(from);
    const toDate = new Date(to);

    const [totals] = await db
      .select({
        totalSeconds: sql`COALESCE(SUM(${dailyActivity.timeSeconds}), 0)`.as('total_seconds'),
        visitCount: sql`COALESCE(SUM(${dailyActivity.visitCount}), 0)`.as('visit_count'),
      })
      .from(dailyActivity)
      .where(
        and(
          eq(dailyActivity.userId, userId),
          eq(dailyActivity.domain, domain),
          gte(dailyActivity.date, fromDate),
          lte(dailyActivity.date, toDate)
        )
      );

    const [longestSession] = await db
      .select({
        durationSeconds: sql`EXTRACT(EPOCH FROM (${activityIntervals.endedAt} - ${activityIntervals.startedAt}))::integer`.as('duration_seconds'),
        date: sql`${activityIntervals.date}::text`.as('date'),
        startedAt: activityIntervals.startedAt,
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
      .orderBy(desc(sql`EXTRACT(EPOCH FROM (${activityIntervals.endedAt} - ${activityIntervals.startedAt}))`))
      .limit(1);

    const [firstLast] = await db
      .select({
        firstVisit: sql`MIN(${dailyActivity.date})::text`.as('first_visit'),
        lastVisit: sql`MAX(${dailyActivity.date})::text`.as('last_visit'),
      })
      .from(dailyActivity)
      .where(
        and(
          eq(dailyActivity.userId, userId),
          eq(dailyActivity.domain, domain)
        )
      );

    const dailyBreakdown = await db
      .select({
        date: sql`${dailyActivity.date}::text`.as('date'),
        seconds: dailyActivity.timeSeconds,
        visits: dailyActivity.visitCount,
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
      .orderBy(asc(dailyActivity.date));

    const hourlyProfile = await db
      .select({
        hour: sql`EXTRACT(HOUR FROM ${activityIntervals.startedAt})::integer`.as('hour'),
        avgSeconds: sql`AVG(EXTRACT(EPOCH FROM (${activityIntervals.endedAt} - ${activityIntervals.startedAt})))::integer`.as('avg_seconds'),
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
      .groupBy(sql`EXTRACT(HOUR FROM ${activityIntervals.startedAt})`)
      .orderBy(sql`EXTRACT(HOUR FROM ${activityIntervals.startedAt})`);

    const recentSessions = await db
      .select({
        startedAt: activityIntervals.startedAt,
        endedAt: activityIntervals.endedAt,
        durationSeconds: sql`EXTRACT(EPOCH FROM (${activityIntervals.endedAt} - ${activityIntervals.startedAt}))::integer`.as('duration_seconds'),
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
      .orderBy(desc(activityIntervals.startedAt))
      .limit(10);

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

    const totalSec = Number(totals.totalSeconds);
    const visitCount = Number(totals.visitCount);
    const avgSession = visitCount > 0 ? Math.round(totalSec / visitCount) : 0;
    const resolvedCategory = category?.category ?? getCategoryForDomain(domain);

    return NextResponse.json({
      domain,
      category: resolvedCategory,
      totalSeconds: totalSec,
      visitCount,
      avgSessionSeconds: avgSession,
      longestSession: longestSession ? {
        seconds: longestSession.durationSeconds,
        date: longestSession.date,
        startedAt: longestSession.startedAt,
      } : null,
      firstVisitDate: firstLast.firstVisit ?? null,
      lastVisitDate: firstLast.lastVisit ?? null,
      dailyBreakdown: dailyBreakdown.map(r => ({
        date: r.date,
        seconds: Number(r.seconds),
        visits: Number(r.visits),
      })),
      hourlyProfile: hourlyProfile.map(r => ({
        hour: Number(r.hour),
        avgSeconds: Number(r.avgSeconds),
      })),
      recentSessions: recentSessions.map(r => ({
        startedAt: r.startedAt,
        endedAt: r.endedAt,
        durationSeconds: r.durationSeconds,
      })),
    });
  } catch (error) {
    console.error('[stats/sites/domain] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch site details' },
      { status: 500 }
    );
  }
}
