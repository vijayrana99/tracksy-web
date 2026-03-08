import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { requireAuth } from '@/lib/auth/middleware';
import { focusBlocks, pomodoroSessions, hourlyActivity, dailyActivity, userPreferences } from '@/lib/db/schema';
import { eq, and, gte, lte, sql, desc, asc } from 'drizzle-orm';
import { getCategoryForDomain } from '@/lib/utils/categories';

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
        const toDate = new Date(to);
        // Ensure toDate includes the full end day
        if (to.length <= 10) toDate.setHours(23, 59, 59, 999);

        // 1. Focus Blocks (Deep Work Timeline)
        const blocks = await db
            .select()
            .from(focusBlocks)
            .where(
                and(
                    eq(focusBlocks.userId, userId),
                    gte(focusBlocks.actualStart, fromDate),
                    lte(focusBlocks.actualEnd, toDate)
                )
            )
            .orderBy(desc(focusBlocks.actualStart));

        // 2. Daily Focus/Distraction (Stacked Area Chart)
        // Adjust aggregation to user's timezone
        const dailyData = await db
            .select({
                date: sql`DATE(${dailyActivity.date} AT TIME ZONE 'UTC' AT TIME ZONE ${userTz})`.as('date'),
                domain: dailyActivity.domain,
                timeSeconds: dailyActivity.timeSeconds,
            })
            .from(dailyActivity)
            .where(
                and(
                    eq(dailyActivity.userId, userId),
                    gte(dailyActivity.date, fromDate),
                    lte(dailyActivity.date, toDate)
                )
            );

        const dailyMap = new Map<string, { focus: number; distraction: number; neutral: number; total: number }>();
        dailyData.forEach(row => {
            const d = row.date instanceof Date ? row.date.toISOString().split('T')[0] : String(row.date);
            if (!dailyMap.has(d)) dailyMap.set(d, { focus: 0, distraction: 0, neutral: 0, total: 0 });
            const stats = dailyMap.get(d)!;
            const category = getCategoryForDomain(row.domain);

            const time = row.timeSeconds || 0;
            stats.total += time;
            if (category === 'Work' || category === 'Education') {
                stats.focus += time;
            } else if (category === 'Entertainment' || category === 'Social') {
                stats.distraction += time;
            } else {
                stats.neutral += time;
            }
        });

        const dailyFocus = Array.from(dailyMap.entries()).map(([date, stats]) => ({
            date,
            focus: stats.total > 0 ? Math.round((stats.focus / stats.total) * 100) : 0,
            distraction: stats.total > 0 ? Math.round((stats.distraction / stats.total) * 100) : 0,
            neutral: stats.total > 0 ? Math.round((stats.neutral / stats.total) * 100) : 0,
            totalSeconds: stats.total
        })).sort((a, b) => a.date.localeCompare(b.date));

        // 3. Context Switches (Hourly session counts)
        const hourlySwitches = await db
            .select({
                hour: hourlyActivity.hour,
                switches: sql`SUM(${hourlyActivity.sessionCount})`.as('switches'),
            })
            .from(hourlyActivity)
            .where(
                and(
                    eq(hourlyActivity.userId, userId),
                    gte(hourlyActivity.date, fromDate),
                    lte(hourlyActivity.date, toDate)
                )
            )
            .groupBy(hourlyActivity.hour)
            .orderBy(asc(hourlyActivity.hour));

        // 4. Pomodoro Sessions
        const pomos = await db
            .select()
            .from(pomodoroSessions)
            .where(
                and(
                    eq(pomodoroSessions.userId, userId),
                    gte(pomodoroSessions.startedAt, fromDate),
                    lte(pomodoroSessions.startedAt, toDate)
                )
            );

        const pomodoroCompleted = pomos.reduce((a, s) => a + (s.cyclesCompleted || 0), 0);
        const pomodoroTarget = pomos.reduce((a, s) => a + (s.cyclesTarget || 4), 0);

        // 5. Overall Focus Score
        const avgAdherence = blocks.length > 0
            ? Math.round(blocks.reduce((a, b) => a + (b.adherenceScore || 0), 0) / blocks.length)
            : 0;

        // Fallback to time-based focus score if no blocks
        const timeFocusScore = dailyFocus.length > 0
            ? Math.round(dailyFocus.reduce((a, d) => a + d.focus, 0) / dailyFocus.length)
            : 0;

        const focusScore = blocks.length > 0 ? avgAdherence : timeFocusScore;

        return NextResponse.json({
            focusScore,
            prevFocusScore: Math.max(0, focusScore - 5), // Mock delta for now
            dailyFocus,
            deepWorkBlocks: blocks.map(b => ({
                id: b.id,
                label: b.label,
                date: b.actualStart?.toISOString().split('T')[0],
                start: b.actualStart?.toISOString(), // Full ISO string
                end: b.actualEnd?.toISOString(),     // Full ISO string
                durationSeconds: b.actualEnd && b.actualStart ? (b.actualEnd.getTime() - b.actualStart.getTime()) / 1000 : 0,
                adherenceScore: b.adherenceScore
            })),
            switchesByHour: hourlySwitches.map(h => ({
                hour: `${h.hour % 12 || 12}${h.hour >= 12 ? 'pm' : 'am'}`,
                switches: Number(h.switches)
            })),
            pomodoroSummary: {
                completed: pomodoroCompleted,
                target: pomodoroTarget,
                rate: pomodoroTarget > 0 ? Math.round((pomodoroCompleted / pomodoroTarget) * 100) : 0,
                streak: 0 // Placeholder
            },
            pomodoroSessions: pomos.map(s => ({
                date: s.startedAt.toISOString().split('T')[0],
                completed: s.cyclesCompleted,
                target: s.cyclesTarget
            }))
        });
    } catch (error) {
        console.error('[stats/focus] GET error:', error);
        return NextResponse.json(
            { error: 'Failed to fetch focus stats' },
            { status: 500 }
        );
    }
}
