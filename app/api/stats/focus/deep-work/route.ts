import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { requireAuth } from '@/lib/auth/middleware';
import { activityIntervals, siteCategories } from '@/lib/db/schema';
import { and, eq, gte, lte, sql } from 'drizzle-orm';
import { getCategoryForDomain } from '@/lib/utils/categories';

export async function GET(request: Request) {
  try {
    const authUser = await requireAuth(request.headers);
    const userId = authUser.userId;

    const { searchParams } = new URL(request.url);
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    const minBlockMin = parseInt(searchParams.get('minBlockMinutes') ?? '25');
    const maxGapMin = parseInt(searchParams.get('maxGapMinutes') ?? '3');

    if (!from || !to) {
      return NextResponse.json({ error: 'from and to are required' }, { status: 400 });
    }

    const fromDate = new Date(from);
    const toDate = new Date(to);

    const intervals = await db
      .select({
        domain: activityIntervals.domain,
        date: sql`${activityIntervals.date}::text`.as('date'),
        startedAt: activityIntervals.startedAt,
        endedAt: activityIntervals.endedAt,
        category: siteCategories.category,
      })
      .from(activityIntervals)
      .leftJoin(
        siteCategories,
        and(
          eq(siteCategories.userId, userId),
          eq(siteCategories.domain, activityIntervals.domain)
        )
      )
      .where(
        and(
          eq(activityIntervals.userId, userId),
          gte(activityIntervals.date, fromDate),
          lte(activityIntervals.date, toDate)
        )
      )
      .orderBy(activityIntervals.startedAt);

    const rows = intervals.map(r => ({
      domain: r.domain as string,
      date: r.date as string,
      startedAt: r.startedAt,
      endedAt: r.endedAt,
      category: r.category !== null ? r.category : getCategoryForDomain(r.domain as string),
    }));

    const WORK_CATEGORIES = new Set(['Work', 'Education']);
    const maxGapMs = maxGapMin * 60 * 1000;
    const minBlockMs = minBlockMin * 60 * 1000;

    const deepWorkBlocks: Array<{
      domain: string;
      date: string;
      startedAt: Date;
      endedAt: Date;
      durationSeconds: number;
    }> = [];

    let blockStart: Date | null = null;
    let blockEnd: Date | null = null;
    let blockDomain = '';
    let blockDate = '';
    let totalTrackedMs = 0;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const isWork = WORK_CATEGORIES.has(row.category);
      const start = new Date(row.startedAt);
      const end = new Date(row.endedAt);

      if (!isWork) {
        if (blockStart && blockEnd) {
          const gapMs = start.getTime() - blockEnd.getTime();
          if (gapMs > maxGapMs) {
            if (totalTrackedMs >= minBlockMs) {
              deepWorkBlocks.push({
                domain: blockDomain,
                date: blockDate,
                startedAt: blockStart,
                endedAt: blockEnd,
                durationSeconds: Math.round(totalTrackedMs / 1000),
              });
            }
            blockStart = null; blockEnd = null; totalTrackedMs = 0;
          }
        }
        continue;
      }

      if (!blockStart) {
        blockStart = start;
        blockEnd = end;
        blockDomain = row.domain;
        blockDate = row.date;
        totalTrackedMs = end.getTime() - start.getTime();
      } else if (blockEnd) {
        const gapMs = start.getTime() - blockEnd.getTime();
        if (gapMs > maxGapMs) {
          if (totalTrackedMs >= minBlockMs) {
            deepWorkBlocks.push({
              domain: blockDomain,
              date: blockDate,
              startedAt: blockStart,
              endedAt: blockEnd,
              durationSeconds: Math.round(totalTrackedMs / 1000),
            });
          }
          blockStart = start;
          blockEnd = end;
          blockDomain = row.domain;
          blockDate = row.date;
          totalTrackedMs = end.getTime() - start.getTime();
        } else {
          blockEnd = end;
          totalTrackedMs += end.getTime() - start.getTime();
        }
      }
    }

    if (blockStart && blockEnd && totalTrackedMs >= minBlockMs) {
      deepWorkBlocks.push({
        domain: blockDomain,
        date: blockDate,
        startedAt: blockStart,
        endedAt: blockEnd,
        durationSeconds: Math.round(totalTrackedMs / 1000),
      });
    }

    const totalBlocks = deepWorkBlocks.length;
    const totalDeepWorkSeconds = deepWorkBlocks.reduce((s, b) => s + b.durationSeconds, 0);
    const avgBlockSeconds = totalBlocks > 0 ? Math.round(totalDeepWorkSeconds / totalBlocks) : 0;
    const longestBlock = deepWorkBlocks.reduce(
      (max, b) => b.durationSeconds > (max?.durationSeconds ?? 0) ? b : max,
      null as typeof deepWorkBlocks[0] | null
    );

    const byDate = new Map<string, typeof deepWorkBlocks>();
    for (const block of deepWorkBlocks) {
      if (!byDate.has(block.date)) byDate.set(block.date, []);
      byDate.get(block.date)!.push(block);
    }

    return NextResponse.json({
      totalBlocks,
      totalDeepWorkSeconds,
      avgBlockSeconds,
      longestBlock: longestBlock ? {
        domain: longestBlock.domain,
        date: longestBlock.date,
        durationSeconds: longestBlock.durationSeconds,
      } : null,
      blocksByDay: Array.from(byDate.entries()).map(([date, blocks]) => ({
        date,
        blocks: blocks.map(b => ({
          domain: b.domain,
          startedAt: b.startedAt.toISOString(),
          endedAt: b.endedAt.toISOString(),
          durationSeconds: b.durationSeconds,
        })),
      })).sort((a, b) => a.date.localeCompare(b.date)),
    });
  } catch (error) {
    console.error('[stats/focus/deep-work] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch deep work stats' },
      { status: 500 }
    );
  }
}
