import { evaluateGoals, generateWeeklyInsights, evaluateFocusBlock } from '../ai/evaluator'
import { db } from '../db/client'
import { focusBlocks } from '../db/schema'
import { eq, and, isNull, lte } from 'drizzle-orm'

/**
 * Registers all background jobs.
 * This should be called from instrumentation.ts in the Node.js runtime.
 */
export function registerJobs() {
    console.log('[jobs] Registering background jobs...')

    // 1. Sync Calendars - every 30 minutes
    setInterval(async () => {
        try {
            console.log('[jobs] Running syncCalendars...')
            // Implementation: Fetch users with calendar integrations and trigger sync
        } catch (err) {
            console.error('[jobs] syncCalendars failed:', err)
        }
    }, 30 * 60 * 1000)

    // 2. Evaluate Recently Ended Focus Blocks - every 5 minutes
    setInterval(async () => {
        try {
            console.log('[jobs] Running evaluateFocusBlocks...')
            const now = new Date()
            const blocksToEvaluate = await db.select()
                .from(focusBlocks)
                .where(and(
                    isNull(focusBlocks.adherenceScore),
                    lte(focusBlocks.scheduledEnd, now)
                ))

            for (const block of blocksToEvaluate) {
                await evaluateFocusBlock(block.id)
            }
        } catch (err) {
            console.error('[jobs] evaluateFocusBlocks failed:', err)
        }
    }, 5 * 60 * 1000)

    // 3. Nightly Evaluation - daily at 00:05 UTC (simplified setInterval)
    // In a real production environment, use a proper cron library
    setInterval(async () => {
        try {
            const now = new Date()
            if (now.getUTCHours() === 0 && now.getUTCMinutes() >= 5 && now.getUTCMinutes() < 10) {
                console.log('[jobs] Running nightly evaluation...')
                // Trigger batch evaluation for all users
            }
        } catch (err) {
            console.error('[jobs] Nightly batch failed:', err)
        }
    }, 5 * 60 * 1000)

    // 4. Weekly Insights - every Monday at 01:00 UTC
    setInterval(async () => {
        try {
            const now = new Date()
            if (now.getUTCDay() === 1 && now.getUTCHours() === 1 && now.getUTCMinutes() >= 0 && now.getUTCMinutes() < 10) {
                console.log('[jobs] Generating weekly insights...')
                // Generate insights for all users
            }
        } catch (err) {
            console.error('[jobs] Weekly insights failed:', err)
        }
    }, 10 * 60 * 1000)

    // 5. Pruning Jobs - daily at 02:00-02:30 UTC
    setInterval(async () => {
        try {
            const now = new Date()
            if (now.getUTCHours() === 2 && now.getUTCMinutes() >= 0 && now.getUTCMinutes() < 10) {
                console.log('[jobs] Pruning old records...')
                // Prune notificationDeliveries, aiSuggestions, pageVisits
            }
        } catch (err) {
            console.error('[jobs] Pruning failed:', err)
        }
    }, 10 * 60 * 1000)
}
