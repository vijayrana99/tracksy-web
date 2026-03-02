import { db } from '@/lib/db/client'
import {
    aiSuggestions,
    userGoals,
    goalProgress,
    focusBlocks,
    calendarEvents,
    dailyActivity,
    trackedSites,
    userPreferences,
    sessionIntents
} from '@/lib/db/schema'
import { eq, and, gte, lte, desc, sql } from 'drizzle-orm'
import { config } from '@/lib/config'

export type RuleContext = {
    userId: string
    now: Date
    activeFocusBlock?: any
    recentActivity?: any[]
    upcomingEvents?: any[]
    activeGoals?: any[]
    dailyStats?: any
    preferences: any
    triggerDomain?: string
}

export type SuggestionOutput = {
    ruleId: string
    triggerDomain?: string
    title: string
    body: string
    ctaText?: string
    ctaAction?: string
}

export async function buildContext(userId: string, triggerDomain?: string): Promise<RuleContext> {
    const now = new Date()
    const todayStart = new Date(now)
    todayStart.setHours(0, 0, 0, 0)

    // 1. Preferences
    const [prefs] = await db.select().from(userPreferences).where(eq(userPreferences.userId, userId))

    // 2. Active Focus Block
    const [activeBlock] = await db.select({
        id: focusBlocks.id,
        label: focusBlocks.label,
        scheduledStart: focusBlocks.scheduledStart,
        scheduledEnd: focusBlocks.scheduledEnd,
        blockedDomains: focusBlocks.blockedDomains,
        intentText: sessionIntents.intentText
    })
        .from(focusBlocks)
        .leftJoin(sessionIntents, eq(focusBlocks.id, sessionIntents.focusBlockId))
        .where(and(
            eq(focusBlocks.userId, userId),
            lte(focusBlocks.scheduledStart, now),
            gte(focusBlocks.scheduledEnd, now)
        ))
        .limit(1)

    // 3. Active Goals
    const goals = await db.select().from(userGoals).where(and(eq(userGoals.userId, userId), eq(userGoals.isActive, true)))

    // 4. Daily Stats (Time per domain today)
    const stats = await db.select().from(dailyActivity).where(and(eq(dailyActivity.userId, userId), eq(dailyActivity.date, todayStart)))

    // 5. Recent Activity (last 10m)
    // Potentially fetch from activityIntervals if needed, but for rules we mainly need current sync data

    // 6. Current or Upcoming Events (next 2h)
    const twoHoursLater = new Date(now.getTime() + 2 * 60 * 60 * 1000)
    const events = await db.select()
        .from(calendarEvents)
        .where(
            and(
                eq(calendarEvents.userId, userId),
                lte(calendarEvents.startsAt, twoHoursLater),
                gte(calendarEvents.endsAt, now)
            )
        )

    return {
        userId,
        now,
        activeFocusBlock: activeBlock,
        activeGoals: goals,
        dailyStats: stats,
        upcomingEvents: events,
        preferences: prefs,
        triggerDomain
    }
}

export function checkGuards(ctx: RuleContext): boolean {
    if (!ctx.preferences.aiSuggestionsEnabled) return false

    // Quiet hours check
    if (ctx.preferences.quietHoursStart && ctx.preferences.quietHoursEnd) {
        const [qStartH, qStartM] = ctx.preferences.quietHoursStart.split(':').map(Number)
        const [qEndH, qEndM] = ctx.preferences.quietHoursEnd.split(':').map(Number)

        const nowH = ctx.now.getHours()
        const nowM = ctx.now.getMinutes()

        const nowMinutes = nowH * 60 + nowM
        const startMinutes = qStartH * 60 + qStartM
        const endMinutes = qEndH * 60 + qEndM

        if (startMinutes < endMinutes) {
            if (nowMinutes >= startMinutes && nowMinutes <= endMinutes) return false
        } else {
            // Overnight quiet hours (e.g. 22:00 - 07:00)
            if (nowMinutes >= startMinutes || nowMinutes <= endMinutes) return false
        }
    }

    return true
}

export async function evaluate(ctx: RuleContext): Promise<SuggestionOutput | null> {
    if (!checkGuards(ctx)) return null

    const rules = [
        ruleFocusBlockReminder,
        ruleInMeetingDistraction,
        ruleFocusBlockActiveDrift,
        ruleDailyLimitExceeded,
        ruleDailyLimitAtRisk,
        ruleContinuousWorkBreak,
        ruleGoalMetCelebration,
        ruleStreakAtRisk,
        ruleWeeklyInsightReady,
    ]

    for (const rule of rules) {
        const suggestion = await rule(ctx)
        if (suggestion) {
            // check cooldown for this rule
            const cooldownMs = config.ai.suggestionCooldownHours * 60 * 60 * 1000
            const lastSuggestion = await db.select()
                .from(aiSuggestions)
                .where(
                    and(
                        eq(aiSuggestions.userId, ctx.userId),
                        eq(aiSuggestions.ruleId, suggestion.ruleId),
                        gte(aiSuggestions.generatedAt, new Date(ctx.now.getTime() - cooldownMs))
                    )
                )
                .orderBy(desc(aiSuggestions.generatedAt))
                .limit(1)

            if (lastSuggestion.length === 0) {
                return suggestion
            }
        }
    }

    return null
}

// 1. FOCUS_BLOCK_REMINDER
export async function ruleFocusBlockReminder(ctx: RuleContext): Promise<SuggestionOutput | null> {
    // Check if a focus block is starting in the next 5 minutes and hasn't started yet
    const nextFiveMin = new Date(ctx.now.getTime() + 5 * 60 * 1000)
    const [upcomingBlock] = await db.select()
        .from(focusBlocks)
        .where(
            and(
                eq(focusBlocks.userId, ctx.userId),
                gte(focusBlocks.scheduledStart, ctx.now),
                lte(focusBlocks.scheduledStart, nextFiveMin),
                sql`${focusBlocks.actualStart} IS NULL`
            )
        )

    if (upcomingBlock) {
        return {
            ruleId: 'FOCUS_BLOCK_REMINDER',
            title: 'Ready for deep work?',
            body: `Your focus block "${upcomingBlock.label || 'Untitled'}" starts in a few minutes.`,
            ctaText: 'Start now',
            ctaAction: 'start_focus_block'
        }
    }
    return null
}

// 2. IN_MEETING_DISTRACTION
export async function ruleInMeetingDistraction(ctx: RuleContext): Promise<SuggestionOutput | null> {
    if (!ctx.triggerDomain) return null

    const currentMeeting = ctx.upcomingEvents?.find(e => e.isBusy && e.startsAt <= ctx.now && e.endsAt >= ctx.now)
    if (!currentMeeting) return null

    // Distraction detection: social media domains
    const distractingDomains = ['facebook.com', 'twitter.com', 'x.com', 'instagram.com', 'youtube.com', 'reddit.com', 'netflix.com', 'twitch.tv']

    if (distractingDomains.includes(ctx.triggerDomain.toLowerCase())) {
        return {
            ruleId: 'IN_MEETING_DISTRACTION',
            triggerDomain: ctx.triggerDomain,
            title: 'In a meeting?',
            body: `You have "${currentMeeting.title || 'a meeting'}" right now. Staying focused?`,
            ctaText: 'Back to work',
            ctaAction: 'view_dashboard'
        }
    }

    return null
}

// 3. DAILY_LIMIT_EXCEEDED
export async function ruleDailyLimitExceeded(ctx: RuleContext): Promise<SuggestionOutput | null> {
    const limitGoals = ctx.activeGoals?.filter(g => g.goalType === 'daily_limit')
    for (const goal of limitGoals || []) {
        const stat = ctx.dailyStats?.find((s: any) =>
            (goal.scope === 'domain' && s.domain === goal.domain) ||
            (goal.scope === 'total') // simplified for now
        )
        if (stat && stat.timeSeconds >= goal.targetSeconds) {
            return {
                ruleId: 'DAILY_LIMIT_EXCEEDED',
                triggerDomain: goal.domain,
                title: 'Daily limit reached',
                body: `You've spent over ${Math.floor(goal.targetSeconds / 60)}m on ${goal.domain || 'restricted sites'}.`,
                ctaText: 'Block site',
                ctaAction: 'block_domain'
            }
        }
    }
    return null
}

// 4. DAILY_LIMIT_AT_RISK
export async function ruleDailyLimitAtRisk(ctx: RuleContext): Promise<SuggestionOutput | null> {
    const limitGoals = ctx.activeGoals?.filter(g => g.goalType === 'daily_limit')
    for (const goal of limitGoals || []) {
        const stat = ctx.dailyStats?.find((s: any) =>
            (goal.scope === 'domain' && s.domain === goal.domain) ||
            (goal.scope === 'total')
        )
        if (stat && stat.timeSeconds >= goal.targetSeconds * 0.8 && stat.timeSeconds < goal.targetSeconds) {
            return {
                ruleId: 'DAILY_LIMIT_AT_RISK',
                triggerDomain: goal.domain,
                title: 'Approaching limit',
                body: `You're at 80% of your daily limit for ${goal.domain || 'restricted sites'}.`,
                ctaText: 'View stats',
                ctaAction: 'view_stats'
            }
        }
    }
    return null
}

// 5. FOCUS_BLOCK_ACTIVE_DRIFT
export async function ruleFocusBlockActiveDrift(ctx: RuleContext): Promise<SuggestionOutput | null> {
    if (!ctx.activeFocusBlock || !ctx.triggerDomain) return null

    const blocked = ctx.activeFocusBlock.blockedDomains as string[] || []

    // Check if the trigger domain is explicitly blocked for this session
    if (blocked.includes(ctx.triggerDomain.toLowerCase())) {
        return {
            ruleId: 'FOCUS_BLOCK_ACTIVE_DRIFT',
            triggerDomain: ctx.triggerDomain,
            title: 'Stay Focused!',
            body: ctx.activeFocusBlock.intentText
                ? `You're working on "${ctx.activeFocusBlock.intentText}". Is ${ctx.triggerDomain} part of the plan?`
                : `You are in a "${ctx.activeFocusBlock.label || 'Focus Block'}" session. Is ${ctx.triggerDomain} helping you?`,
            ctaText: 'Back to Focus',
            ctaAction: 'view_focus'
        }
    }

    return null
}

// 6. CONTINUOUS_WORK_BREAK
export async function ruleContinuousWorkBreak(ctx: RuleContext): Promise<SuggestionOutput | null> {
    const thresholdMs = config.ai.focusThresholdMinutes * 60 * 1000

    // Sum total time in 'work' category or productive domains today
    const totalWorkSeconds = ctx.dailyStats
        ?.filter((s: any) => s.category === 'work' || ['github.com', 'stackoverflow.com', 'docs.google.com'].includes(s.domain))
        .reduce((sum: number, s: any) => sum + s.timeSeconds, 0) || 0

    if (totalWorkSeconds * 1000 >= thresholdMs) {
        return {
            ruleId: 'CONTINUOUS_WORK_BREAK',
            title: 'Time for a break?',
            body: `You've been focused for over ${config.ai.focusThresholdMinutes} minutes. A short break can boost your productivity.`,
            ctaText: 'Take a break',
            ctaAction: 'start_break'
        }
    }
    return null
}

// 7. STREAK_AT_RISK
export async function ruleStreakAtRisk(ctx: RuleContext): Promise<SuggestionOutput | null> {
    const streakGoals = ctx.activeGoals?.filter(g => g.goalType === 'streak')
    for (const goal of streakGoals || []) {
        // If it's late in the day (e.g. after 8 PM) and goal isn't met yet
        if (ctx.now.getHours() >= 20) {
            const stat = ctx.dailyStats?.find((s: any) =>
                (goal.scope === 'domain' && s.domain === goal.domain) ||
                (goal.scope === 'total')
            )

            if (!stat || stat.timeSeconds < (goal.targetSeconds || 0)) {
                return {
                    ruleId: 'STREAK_AT_RISK',
                    triggerDomain: goal.domain || 'total',
                    title: 'Keep the streak alive!',
                    body: `You haven't met your goal for ${goal.label || goal.domain || 'today'} yet. Don't break your streak!`,
                    ctaText: 'Go for it',
                    ctaAction: 'view_goals'
                }
            }
        }
    }
    return null
}

// 8. GOAL_MET_CELEBRATION
export async function ruleGoalMetCelebration(ctx: RuleContext): Promise<SuggestionOutput | null> {
    const minGoals = ctx.activeGoals?.filter(g => g.goalType === 'daily_minimum')
    for (const goal of minGoals || []) {
        const stat = ctx.dailyStats?.find((s: any) =>
            (goal.scope === 'domain' && s.domain === goal.domain) ||
            (goal.scope === 'total')
        )

        if (stat && stat.timeSeconds >= goal.targetSeconds) {
            // Check if we already celebrated this today
            const todayStart = new Date(ctx.now)
            todayStart.setHours(0, 0, 0, 0)

            const alreadyCelebrated = await db.select()
                .from(aiSuggestions)
                .where(
                    and(
                        eq(aiSuggestions.userId, ctx.userId),
                        eq(aiSuggestions.ruleId, 'GOAL_MET_CELEBRATION'),
                        eq(aiSuggestions.triggerDomain, goal.domain || 'total'),
                        gte(aiSuggestions.generatedAt, todayStart)
                    )
                )
                .limit(1)

            if (alreadyCelebrated.length === 0) {
                return {
                    ruleId: 'GOAL_MET_CELEBRATION',
                    triggerDomain: goal.domain || 'total',
                    title: 'Goal achieved! 🏆',
                    body: `Congratulations! You've met your goal for ${goal.label || goal.domain || 'the day'}.`,
                    ctaText: 'View progress',
                    ctaAction: 'view_goals'
                }
            }
        }
    }
    return null
}

// 9. WEEKLY_INSIGHT_READY
export async function ruleWeeklyInsightReady(ctx: RuleContext): Promise<SuggestionOutput | null> {
    // After nightly batch on Monday
    return null
}
