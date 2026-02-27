import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { requireAuth } from '@/lib/auth/middleware';
import { hourlyActivity } from '@/lib/db/schema';
import { eq, and, gte, lte, sql } from 'drizzle-orm';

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

    const rows = await db
      .select({
        date: sql`DATE(${hourlyActivity.date})`.as('date'),
        hour: hourlyActivity.hour,
        totalSeconds: sql`SUM(${hourlyActivity.timeSeconds})`.as('total_seconds'),
        sessionCount: sql`SUM(${hourlyActivity.sessionCount})`.as('session_count'),
      })
      .from(hourlyActivity)
      .where(
        and(
          eq(hourlyActivity.userId, userId),
          gte(hourlyActivity.date, fromDate),
          lte(hourlyActivity.date, toDate)
        )
      )
      .groupBy(sql`DATE(${hourlyActivity.date})`, hourlyActivity.hour)
      .orderBy(sql`DATE(${hourlyActivity.date})`, hourlyActivity.hour);

    return NextResponse.json({
      rows: rows.map(r => ({
        date: r.date instanceof Date ? r.date.toISOString().split('T')[0] : r.date,
        hour: r.hour,
        totalSeconds: Number(r.totalSeconds),
        sessionCount: Number(r.sessionCount),
      })),
    });
  } catch (error) {
    console.error('[stats/heatmap] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch heatmap data' },
      { status: 500 }
    );
  }
}
