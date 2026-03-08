import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db/client'
import { focusBlocks } from '@/lib/db/schema'
import { eq, and, gte, lte } from 'drizzle-orm'
import { requireAuth } from '@/lib/auth/middleware'
import { CreateFocusBlockSchema } from '@/lib/validators'
import { config } from '@/lib/config'

export async function GET(req: NextRequest) {
    try {
        const { userId } = await requireAuth(req.headers)

        if (!config.features.focusBlocks) {
            return NextResponse.json({ error: 'Focus blocks feature is disabled' }, { status: 403 })
        }

        const { searchParams } = new URL(req.url)
        const from = searchParams.get('from')
        const to = searchParams.get('to')

        let query = db.select().from(focusBlocks).where(eq(focusBlocks.userId, userId))

        if (from && to) {
            query = db.select().from(focusBlocks).where(
                and(
                    eq(focusBlocks.userId, userId),
                    gte(focusBlocks.scheduledStart, new Date(from)),
                    lte(focusBlocks.scheduledStart, new Date(to))
                )
            )
        }

        const blocks = await query.execute()

        return NextResponse.json({ blocks })
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: err.status || 500 })
    }
}

export async function POST(req: NextRequest) {
    try {
        const { userId } = await requireAuth(req.headers)

        if (!config.features.focusBlocks) {
            return NextResponse.json({ error: 'Focus blocks feature is disabled' }, { status: 403 })
        }

        const body = await req.json()
        const validated = CreateFocusBlockSchema.parse(body)

        const [block] = await db.insert(focusBlocks).values({
            userId,
            label: validated.label,
            status: validated.status,
            scheduledStart: new Date(validated.scheduledStart),
            scheduledEnd: new Date(validated.scheduledEnd),
            actualStart: validated.actualStart ? new Date(validated.actualStart) : undefined,
            actualEnd: validated.actualEnd ? new Date(validated.actualEnd) : undefined,
            recurrence: validated.recurrence,
            recurrenceDayOfWeek: validated.recurrenceDayOfWeek,
            blockedCategories: validated.blockedCategories,
            blockedDomains: validated.blockedDomains,
            enabled: validated.enabled,
        }).returning()

        return NextResponse.json({ block }, { status: 201 })
    } catch (err: any) {
        if (err.name === 'ZodError') {
            return NextResponse.json({ error: 'Validation failed', details: err.errors }, { status: 400 })
        }
        return NextResponse.json({ error: err.message }, { status: err.status || 500 })
    }
}
