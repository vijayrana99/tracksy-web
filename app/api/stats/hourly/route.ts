import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { requireAuth } from '@/lib/auth/middleware';
import { hourlyActivity, userPreferences } from '@/lib/db/schema';
import { eq, and, gte, lte, sql, asc } from 'drizzle-orm';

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
        fromDate.setUTCHours(0, 0, 0, 0);
        const toDate = new Date(to);
        toDate.setUTCHours(23, 59, 59, 999);

        // Use a subquery to calculate local hour, then aggregate in the outer query
        // This avoids Postgres "must appear in the GROUP BY clause" errors with complex expressions
        const sq = db
            .select({
                localHour: sql`EXTRACT(HOUR FROM ((${hourlyActivity.date} + (${hourlyActivity.hour} * interval '1 hour')) AT TIME ZONE 'UTC' AT TIME ZONE ${userTz}))`.as('local_hour'),
                timeSeconds: hourlyActivity.timeSeconds,
            })
            .from(hourlyActivity)
            .where(
                and(
                    eq(hourlyActivity.userId, userId),
                    gte(hourlyActivity.date, fromDate),
                    lte(hourlyActivity.date, toDate)
                )
            )
            .as('sq');

        const hourlyDataList = await db
            .select({
                hour: sq.localHour,
                totalSeconds: sql`SUM(${sq.timeSeconds})`.as('total_seconds'),
            })
            .from(sq)
            .groupBy(sq.localHour)
            .orderBy(asc(sq.localHour));

        return NextResponse.json({
            hourlyActivity: hourlyDataList.map(h => ({
                hour: Number(h.hour),
                totalSeconds: Number(h.totalSeconds),
            })),
        });
    } catch (error) {
        console.error('[stats/hourly] GET error:', error);
        return NextResponse.json(
            { error: 'Failed to fetch hourly stats' },
            { status: 500 }
        );
    }
}
