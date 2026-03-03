import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db/client'
import { aiInsights } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { requireAuth } from '@/lib/auth/middleware'
import { config } from '@/lib/config'
import { z } from 'zod'

const PatchInsightSchema = z.object({
    saved: z.boolean().optional(),
    dismissed: z.boolean().optional(),
})

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { userId } = await requireAuth(req.headers)
        const { id } = await params

        const [insight] = await db.select()
            .from(aiInsights)
            .where(and(eq(aiInsights.id, id), eq(aiInsights.userId, userId)))

        if (!insight) {
            return NextResponse.json({ error: 'Insight not found' }, { status: 404 })
        }

        return NextResponse.json(insight)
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
        const { saved, dismissed } = PatchInsightSchema.parse(body)

        const [insight] = await db.select()
            .from(aiInsights)
            .where(and(eq(aiInsights.id, id), eq(aiInsights.userId, userId)))

        if (!insight) {
            return NextResponse.json({ error: 'Insight not found' }, { status: 404 })
        }

        await db.update(aiInsights)
            .set({
                savedByUser: saved !== undefined ? saved : insight.savedByUser,
                dismissedAt: dismissed ? new Date() : insight.dismissedAt,
            })
            .where(eq(aiInsights.id, id))

        return NextResponse.json({ ok: true })
    } catch (err: any) {
        if (err.name === 'ZodError') {
            return NextResponse.json({ error: 'Validation failed', details: err.errors }, { status: 400 })
        }
        return NextResponse.json({ error: err.message }, { status: err.status || 500 })
    }
}
