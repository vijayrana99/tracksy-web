import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db/client'
import { focusBlocks } from '@/lib/db/schema'
import { eq, and, gte, asc } from 'drizzle-orm'
import { requireAuth } from '@/lib/auth/middleware'
import { config } from '@/lib/config'

export async function GET(req: NextRequest) {
    try {
        const { userId } = await requireAuth(req.headers)

        if (!config.features.focusBlocks) {
            return NextResponse.json({ error: 'Focus blocks feature is disabled' }, { status: 403 })
        }

        const now = new Date()
        const [nextBlock] = await db.select()
            .from(focusBlocks)
            .where(
                and(
                    eq(focusBlocks.userId, userId),
                    gte(focusBlocks.scheduledStart, now)
                )
            )
            .orderBy(asc(focusBlocks.scheduledStart))
            .limit(1)

        return NextResponse.json({ block: nextBlock || null })
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: err.status || 500 })
    }
}
