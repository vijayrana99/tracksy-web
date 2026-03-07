import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { requireAuth } from '@/lib/auth/middleware';
import { activityIntervals } from '@/lib/db/schema';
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

    const fromDate = new Date(from);
    const toDate = new Date(to);

    const result = await db
      .select({
        domain: activityIntervals.domain,
        date: sql`${activityIntervals.date}::text`.as('date'),
        hour: sql`EXTRACT(HOUR FROM ${activityIntervals.startedAt})::integer`.as('hour'),
        startedAt: activityIntervals.startedAt,
        endedAt: activityIntervals.endedAt,
      })
      .from(activityIntervals)
      .where(
        and(
          eq(activityIntervals.userId, userId),
          gte(activityIntervals.date, fromDate),
          lte(activityIntervals.date, toDate)
        )
      )
      .orderBy(activityIntervals.startedAt);

    const rows = result.map(r => ({
      domain: r.domain as string,
      date: r.date as string,
      hour: Number(r.hour),
      startedAt: r.startedAt,
      endedAt: r.endedAt,
    }));

    if (rows.length === 0) {
      return NextResponse.json({
        totalSwitches: 0,
        avgSwitchesPerHour: 0,
        switchesByDay: [],
        switchesByHour: [],
      });
    }

    const switchesByDay = new Map<string, number>();
    const switchesByHour = new Map<number, number[]>();
    let totalSwitches = 0;

    for (let i = 1; i < rows.length; i++) {
      const prev = rows[i - 1];
      const curr = rows[i];
      if (prev.domain !== curr.domain) {
        totalSwitches++;
        switchesByDay.set(curr.date, (switchesByDay.get(curr.date) ?? 0) + 1);
        const hour = curr.hour;
        if (!switchesByHour.has(hour)) switchesByHour.set(hour, []);
        switchesByHour.get(hour)!.push(1);
      }
    }

    const totalActiveSeconds = rows.reduce((sum, r) => {
      return sum + (new Date(r.endedAt).getTime() - new Date(r.startedAt).getTime()) / 1000;
    }, 0);

    const avgSwitchesPerHour = totalActiveSeconds > 0
      ? Math.round((totalSwitches / (totalActiveSeconds / 3600)) * 10) / 10
      : 0;

    const hourlyAvg: Array<{ hour: number; avgSwitches: number }> = [];
    for (const [hour, counts] of switchesByHour.entries()) {
      hourlyAvg.push({
        hour,
        avgSwitches: Math.round((counts.reduce((a, b) => a + b, 0) / counts.length) * 10) / 10,
      });
    }

    return NextResponse.json({
      totalSwitches,
      avgSwitchesPerHour,
      switchesByDay: Array.from(switchesByDay.entries())
        .map(([date, switches]) => ({ date, switches }))
        .sort((a, b) => a.date.localeCompare(b.date)),
      switchesByHour: hourlyAvg.sort((a, b) => a.hour - b.hour),
    });
  } catch (error) {
    console.error('[stats/focus/context-switches] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch context switch stats' },
      { status: 500 }
    );
  }
}
