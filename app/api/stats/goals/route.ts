import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { requireAuth } from '@/lib/auth/middleware';
import { userGoals, goalProgress, timeRestrictions, blockedDomains, dailyActivity } from '@/lib/db/schema';
import { eq, and, gte, lte, sql, desc, asc } from 'drizzle-orm';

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

        // 1. Fetch Active Goals
        const activeGoals = await db
            .select()
            .from(userGoals)
            .where(and(eq(userGoals.userId, userId), eq(userGoals.isActive, true)));

        // 2. Fetch Goal Progress for the period
        const progressRecords = await db
            .select()
            .from(goalProgress)
            .where(
                and(
                    eq(goalProgress.userId, userId),
                    gte(goalProgress.date, fromDate),
                    lte(goalProgress.date, toDate)
                )
            )
            .orderBy(asc(goalProgress.date));

        // 3. Fetch Time Restrictions
        const restrictions = await db
            .select()
            .from(timeRestrictions)
            .where(eq(timeRestrictions.userId, userId));

        // 4. Fetch Blocked Domains
        const blocked = await db
            .select()
            .from(blockedDomains)
            .where(eq(blockedDomains.userId, userId));

        // 5. Fetch Daily Activity for restrictions summary (approximate today's usage)
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayActivity = await db
            .select()
            .from(dailyActivity)
            .where(and(eq(dailyActivity.userId, userId), gte(dailyActivity.date, today)));

        // Map data for the UI
        const goalsData = activeGoals.map(goal => {
            const goalHistory = progressRecords.filter(p => p.goalId === goal.id);
            const latest = goalHistory[goalHistory.length - 1];

            // Calculate streak (mock/simple calculation for now)
            let streak = 0;
            for (let i = goalHistory.length - 1; i >= 0; i--) {
                if (goalHistory[i].isMet) streak++;
                else break;
            }

            return {
                id: goal.id,
                type: goal.goalType.includes('limit') ? 'limit' : goal.goalType.includes('minimum') ? 'target' : goal.goalType === 'streak' ? 'streak' : 'reduction',
                domain: goal.domain,
                category: goal.category,
                label: goal.label || (goal.domain ? `Keep ${goal.domain} under limit` : `Productivity Goal`),
                targetValue: goal.targetSeconds || goal.targetDays || 0,
                unit: goal.targetSeconds ? 'seconds' : goal.targetDays ? 'days' : 'percentage',
                periodType: goal.goalType.includes('daily') ? 'daily' : 'weekly',
                isActive: goal.isActive,
                createdAt: goal.createdAt.toISOString().split('T')[0],
                currentValue: latest ? latest.actualValue : 0,
                streak,
                history: goalHistory.map(h => ({
                    date: h.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                    value: h.actualValue,
                    met: h.isMet
                }))
            };
        });

        const restrictionsData = restrictions.map(r => {
            const activity = todayActivity.find(a => a.domain === r.domain);
            return {
                domain: r.domain,
                limitSeconds: r.limitSeconds,
                todaySeconds: activity ? activity.timeSeconds : 0,
                history: [0, 0, 0, 0, 0, 0, activity ? activity.timeSeconds : 0] // Placeholder history
            };
        });

        const blocklistData = blocked.map(b => ({
            domain: b.domain,
            blockedSince: b.createdAt.toISOString().split('T')[0]
        }));

        return NextResponse.json({
            goals: goalsData,
            restrictions: restrictionsData,
            blocklist: blocklistData
        });
    } catch (error) {
        console.error('[stats/goals] GET error:', error);
        return NextResponse.json(
            { error: 'Failed to fetch goals stats' },
            { status: 500 }
        );
    }
}
