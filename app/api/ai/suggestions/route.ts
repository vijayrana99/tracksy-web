import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db/client'
import { aiSuggestions, userPreferences } from '@/lib/db/schema'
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
        const status = searchParams.get('status')
        const limit = parseInt(searchParams.get('limit') || '10', 10)

        let query = db.select()
            .from(aiSuggestions)
            .where(eq(aiSuggestions.userId, userId))
            .orderBy(desc(aiSuggestions.generatedAt))
            .limit(limit)

        if (status) {
            query = db.select()
                .from(aiSuggestions)
                .where(and(eq(aiSuggestions.userId, userId), eq(aiSuggestions.status, status)))
                .orderBy(desc(aiSuggestions.generatedAt))
                .limit(limit)
        }

        const suggestions = await query.execute()

        return NextResponse.json({ suggestions })
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: err.status || 500 })
    }
}
