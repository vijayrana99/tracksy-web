import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db/client'
import { aiInsights } from '@/lib/db/schema'
import { eq, and, desc } from 'drizzle-orm'
import { requireAuth } from '@/lib/auth/middleware'
import { config } from '@/lib/config'

export async function GET(req: NextRequest) {
    try {
        const { userId } = await requireAuth(req.headers)

        if (!config.features.aiSuggestions) {
            return NextResponse.json({ error: 'AI suggestions are disabled' }, { status: 403 })
        }

        const { searchParams } = new URL(req.url)
        const limit = parseInt(searchParams.get('limit') || '10', 10)
        const saved = searchParams.get('saved') === 'true'

        let query = db.select()
            .from(aiInsights)
            .where(eq(aiInsights.userId, userId))
            .orderBy(desc(aiInsights.generatedAt))
            .limit(limit)

        if (searchParams.has('saved')) {
            query = db.select()
                .from(aiInsights)
                .where(and(eq(aiInsights.userId, userId), eq(aiInsights.savedByUser, saved)))
                .orderBy(desc(aiInsights.generatedAt))
                .limit(limit)
        }

        const insights = await query.execute()

        return NextResponse.json({ insights })
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: err.status || 500 })
    }
}
