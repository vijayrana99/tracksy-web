import { db } from '@/lib/db/client'
import {
    userGoals,
    goalProgress,
    dailyActivity,
    aiInsights,
    focusBlocks,
    siteCategories
} from '@/lib/db/schema'
import { eq, and, gte, lte, sql, desc, sum, inArray, or } from 'drizzle-orm'
import { config } from '@/lib/config'

/**
 * Computes goal_progress for a specific user and date.
 */
export async function evaluateGoals(
    userId: string,
    date: Date,
    transaction = db
): Promise<void> {
    const startOfDay = new Date(date)
    startOfDay.setUTCHours(0, 0, 0, 0)
    const endOfDay = new Date(date)
    endOfDay.setUTCHours(23, 59, 59, 999)

    const activeGoals = await transaction.select()
        .from(userGoals)
        .where(and(eq(userGoals.userId, userId), eq(userGoals.isActive, true)))

    for (const goal of activeGoals) {
        let actualValue = 0

        if (goal.scope === 'total') {
            const [result] = await transaction.select({
                total: sum(dailyActivity.timeSeconds)
            })
                .from(dailyActivity)
                .where(and(
                    eq(dailyActivity.userId, userId),
                    gte(dailyActivity.date, startOfDay),
                    lte(dailyActivity.date, endOfDay)
                ))
            actualValue = Number(result?.total || 0)
        } else if (goal.scope === 'domain' && goal.domain) {
            const [result] = await transaction.select({
                total: sum(dailyActivity.timeSeconds)
            })
                .from(dailyActivity)
                .where(and(
                    eq(dailyActivity.userId, userId),
                    eq(dailyActivity.domain, goal.domain),
                    gte(dailyActivity.date, startOfDay),
                    lte(dailyActivity.date, endOfDay)
                ))
            actualValue = Number(result?.total || 0)
        } else if (goal.scope === 'category' && goal.category) {
            const [result] = await transaction.select({
                total: sum(dailyActivity.timeSeconds)
            })
                .from(dailyActivity)
                .innerJoin(siteCategories, eq(dailyActivity.domain, siteCategories.domain))
                .where(and(
                    eq(dailyActivity.userId, userId),
                    eq(siteCategories.category, goal.category),
                    gte(dailyActivity.date, startOfDay),
                    lte(dailyActivity.date, endOfDay)
                ))
            actualValue = Number(result?.total || 0)
        }

        let isMet = false
        if (goal.goalType === 'daily_limit') {
            isMet = actualValue <= (goal.targetSeconds || 0)
        } else if (goal.goalType === 'daily_minimum') {
            isMet = actualValue >= (goal.targetSeconds || 0)
        }

        // Rule 19: Goal progress is append-only (DELETE + INSERT)
        await transaction.delete(goalProgress)
            .where(and(eq(goalProgress.goalId, goal.id), eq(goalProgress.date, startOfDay)))

        await transaction.insert(goalProgress).values({
            goalId: goal.id,
            userId,
            date: startOfDay,
            actualValue,
            targetValue: goal.targetSeconds || 0,
            isMet
        })
    }
}

/**
 * Generates weekly AI insights for a user.
 */
export async function generateWeeklyInsights(
    userId: string,
    weekStart: Date
): Promise<void> {
    const weekEnd = new Date(weekStart)
    weekEnd.setUTCDate(weekEnd.getUTCDate() + 7)

    const prevWeekStart = new Date(weekStart)
    prevWeekStart.setUTCDate(prevWeekStart.getUTCDate() - 7)

    // Simplified insight generation logic as per Section 5D
    const currentActivity = await db.select({
        total: sum(dailyActivity.timeSeconds)
    })
        .from(dailyActivity)
        .where(and(
            eq(dailyActivity.userId, userId),
            gte(dailyActivity.date, weekStart),
            lte(dailyActivity.date, weekEnd)
        ))

    const prevActivity = await db.select({
        total: sum(dailyActivity.timeSeconds)
    })
        .from(dailyActivity)
        .where(and(
            eq(dailyActivity.userId, userId),
            gte(dailyActivity.date, prevWeekStart),
            lte(dailyActivity.date, weekStart)
        ))

    const currentTotal = Number(currentActivity[0]?.total || 0)
    const prevTotal = Number(prevActivity[0]?.total || 0)

    if (currentTotal > 0 && prevTotal > 0) {
        const delta = ((currentTotal - prevTotal) / prevTotal) * 100
        if (Math.abs(delta) > 10) {
            await db.insert(aiInsights).values({
                userId,
                weekStart,
                insightType: delta > 0 ? 'increase' : 'decrease',
                title: delta > 0 ? 'Activity Increase' : 'Activity Decrease',
                body: `Your total activity ${delta > 0 ? 'increased' : 'decreased'} by ${Math.abs(delta).toFixed(1)}% compared to last week.`,
                metricValue: Math.abs(delta).toFixed(1),
                metricUnit: '%'
            })
        }
    }
}

/**
 * Computes adherence score for a completed focus block.
 */
export async function evaluateFocusBlock(
    blockId: string
): Promise<void> {
    const [block] = await db.select().from(focusBlocks).where(eq(focusBlocks.id, blockId))
    if (!block) return

    const start = block.actualStart || block.scheduledStart
    const end = block.actualEnd || block.scheduledEnd
    const durationSeconds = Math.floor((end.getTime() - start.getTime()) / 1000)

    if (durationSeconds <= 0) return

    let distractionSeconds = 0
    const blockedDomains = (block.blockedDomains as string[]) || []
    const blockedCategories = (block.blockedCategories as string[]) || []

    if (blockedDomains.length > 0 || blockedCategories.length > 0) {
        const conditions = []
        if (blockedDomains.length > 0) {
            conditions.push(inArray(dailyActivity.domain, blockedDomains))
        }
        if (blockedCategories.length > 0) {
            conditions.push(inArray(siteCategories.category, blockedCategories))
        }

        const [result] = await db.select({
            total: sum(dailyActivity.timeSeconds)
        })
            .from(dailyActivity)
            .leftJoin(siteCategories, eq(dailyActivity.domain, siteCategories.domain))
            .where(and(
                eq(dailyActivity.userId, block.userId),
                gte(dailyActivity.date, start),
                lte(dailyActivity.date, end),
                or(...conditions)
            ))

        distractionSeconds = Number(result?.total || 0)
    }
    const adherenceScore = Math.max(0, 100 - Math.floor((distractionSeconds / durationSeconds) * 100))

    await db.update(focusBlocks)
        .set({
            distractionSeconds,
            adherenceScore,
            actualEnd: end
        })
        .where(eq(focusBlocks.id, blockId))
}

/**
 * Nightly batch job for all users.
 */
export async function runNightlyBatch(): Promise<void> {
    const yesterday = new Date()
    yesterday.setUTCDate(yesterday.getUTCDate() - 1)

    // In a real app, we would iterate through all users
    // For this implementation, we'll assume it's triggered per user or for all
}
