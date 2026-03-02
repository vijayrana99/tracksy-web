import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db/client'
import { aiSuggestions } from '@/lib/db/schema'
import { requireAuth } from '@/lib/auth/middleware'
import { config } from '@/lib/config'
import { buildContext, evaluate } from '@/lib/ai/rules'

// Simple in-memory per-user rate limiting for the evaluate endpoint
const evaluateLastCalled = new Map<string, number>()

export async function POST(req: NextRequest) {
    try {
        const { userId } = await requireAuth(req.headers)

        if (!config.features.aiSuggestions) {
            return NextResponse.json({ error: 'AI suggestions are disabled' }, { status: 403 })
        }

        // Rate-limit: max 1 call per sync flush interval per user
        const now = Date.now()
        const lastCalled = evaluateLastCalled.get(userId) ?? 0
        if (now - lastCalled < config.sync.flushIntervalMs) {
            return NextResponse.json(
                { error: 'Rate limited — try again shortly' },
                { status: 429 }
            )
        }
        evaluateLastCalled.set(userId, now)

        // Build context for the current user from DB
        const ctx = await buildContext(userId)

        // Run the rule engine
        const suggestion = await evaluate(ctx)

        let suggestionId: string | null = null
        let fired = 0

        if (suggestion) {
            const [inserted] = await db
                .insert(aiSuggestions)
                .values({
                    userId,
                    ruleId: suggestion.ruleId,
                    triggerDomain: suggestion.triggerDomain ?? null,
                    title: suggestion.title,
                    body: suggestion.body,
                    ctaText: suggestion.ctaText ?? null,
                    ctaAction: suggestion.ctaAction ?? null,
                    status: 'pending',
                })
                .returning({ id: aiSuggestions.id })

            suggestionId = inserted?.id ?? null
            fired = 1
        }

        return NextResponse.json({
            evaluated: 1,
            fired,
            suggestionId,
        })
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: err.status || 500 })
    }
}
