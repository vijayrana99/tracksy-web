import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db/client'
import { wellbeingCheckins, users } from '@/lib/db/schema'
import { eq, desc, and, gte, lte } from 'drizzle-orm'
import { requireAuth } from '@/lib/auth/middleware'
import { WellbeingCheckinSchema } from '@/lib/validators'
import { config } from '@/lib/config'

export async function GET(req: NextRequest) {
    try {
        const { userId } = await requireAuth(req.headers)

        if (!config.features.wellbeing) {
            return NextResponse.json({ error: 'Wellbeing features are disabled' }, { status: 403 })
        }

        const url = new URL(req.url)
        const from = url.searchParams.get('from')
        const to = url.searchParams.get('to')

        let query = db.select().from(wellbeingCheckins).where(eq(wellbeingCheckins.userId, userId))

        if (from && to) {
            query = db.select().from(wellbeingCheckins).where(and(
                eq(wellbeingCheckins.userId, userId),
                gte(wellbeingCheckins.checkedInAt, new Date(from)),
                lte(wellbeingCheckins.checkedInAt, new Date(to))
            ))
        }

        const checkins = await query.orderBy(desc(wellbeingCheckins.checkedInAt)).limit(50)
        return NextResponse.json({ checkins })
    } catch (err) {
        console.error('[api/wellbeing/checkins] GET failed:', err)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}

export async function POST(req: NextRequest) {
    try {
        const { userId } = await requireAuth(req.headers)

        if (!config.features.wellbeing) {
            return NextResponse.json({ error: 'Wellbeing features are disabled' }, { status: 403 })
        }

        const body = await req.json()
        const validated = WellbeingCheckinSchema.parse(body)

        const [checkin] = await db.insert(wellbeingCheckins).values({
            userId,
            mood: validated.mood,
            energy: validated.energy,
            stress: validated.stress,
            notes: validated.notes,
            promptedBy: validated.promptedBy || 'manual'
        }).returning()

        return NextResponse.json({ checkin }, { status: 201 })
    } catch (err) {
        if (err instanceof Error && err.name === 'ZodError') {
            return NextResponse.json({ error: 'Validation failed', issues: (err as any).issues }, { status: 422 })
        }
        console.error('[api/wellbeing/checkins] POST failed:', err)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
