import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db/client'
import { goalProgress } from '@/lib/db/schema'
import { eq, and, gte, lte } from 'drizzle-orm'
import { requireAuth } from '@/lib/auth/middleware'
import { config } from '@/lib/config'

export async function GET(req: NextRequest) {
    try {
        const { userId } = await requireAuth(req.headers)

        if (!config.features.goals) {
            return NextResponse.json({ error: 'Goals feature is disabled' }, { status: 403 })
        }

        const { searchParams } = new URL(req.url)
        const from = searchParams.get('from')
        const to = searchParams.get('to')

        if (!from || !to) {
            return NextResponse.json({ error: 'from and to dates are required (YYYY-MM-DD)' }, { status: 400 })
        }

        const progress = await db.select()
            .from(goalProgress)
            .where(
                and(
                    eq(goalProgress.userId, userId),
                    gte(goalProgress.date, new Date(from)),
                    lte(goalProgress.date, new Date(to))
                )
            )

        return NextResponse.json({ progress })
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: err.status || 500 })
    }
}
