import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db/client'
import { aiSuggestions } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { requireAuth } from '@/lib/auth/middleware'
import { SuggestionOutcomeSchema } from '@/lib/validators'
import { config } from '@/lib/config'

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { userId } = await requireAuth(req.headers)
        const { id } = await params

        const [suggestion] = await db.select()
            .from(aiSuggestions)
            .where(and(eq(aiSuggestions.id, id), eq(aiSuggestions.userId, userId)))

        if (!suggestion) {
            return NextResponse.json({ error: 'Suggestion not found' }, { status: 404 })
        }

        return NextResponse.json(suggestion)
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: err.status || 500 })
    }
}

export async function PATCH(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { userId } = await requireAuth(req.headers)

        if (!config.features.aiSuggestions) {
            return NextResponse.json({ error: 'AI suggestions are disabled' }, { status: 403 })
        }

        const { id } = await params
        const body = await req.json()
        const { outcome, feedbackScore, feedbackText, snoozeHours } = SuggestionOutcomeSchema.parse(body)

        const [suggestion] = await db.select()
            .from(aiSuggestions)
            .where(and(eq(aiSuggestions.id, id), eq(aiSuggestions.userId, userId)))

        if (!suggestion) {
            return NextResponse.json({ error: 'Suggestion not found' }, { status: 404 })
        }

        const now = new Date()
        let snoozedUntil = undefined
        if (outcome === 'snoozed' && snoozeHours) {
            snoozedUntil = new Date(now.getTime() + snoozeHours * 60 * 60 * 1000)
        }

        await db.update(aiSuggestions)
            .set({
                status: outcome,
                feedbackScore,
                feedbackText,
                snoozedUntil,
                acceptedAt: outcome === 'accepted' ? now : undefined,
                dismissedAt: outcome === 'dismissed' ? now : undefined,
            })
            .where(eq(aiSuggestions.id, id))

        return NextResponse.json({ ok: true })
    } catch (err: any) {
        if (err.name === 'ZodError') {
            return NextResponse.json({ error: 'Validation failed', details: err.errors }, { status: 400 })
        }
        return NextResponse.json({ error: err.message }, { status: err.status || 500 })
    }
}
