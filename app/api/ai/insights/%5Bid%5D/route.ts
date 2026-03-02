import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db/client'
import { aiInsights } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { requireAuth } from '@/lib/auth/middleware'
import { config } from '@/lib/config'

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
        const { saved, dismissed } = body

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
        return NextResponse.json({ error: err.message }, { status: err.status || 500 })
    }
}
