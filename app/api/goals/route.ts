import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db/client'
import { userGoals, userPreferences } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { requireAuth } from '@/lib/auth/middleware'
import { CreateGoalSchema } from '@/lib/validators'
import { config } from '@/lib/config'

export async function GET(req: NextRequest) {
    try {
        const { userId } = await requireAuth(req.headers)

        if (!config.features.goals) {
            return NextResponse.json({ error: 'Goals feature is disabled' }, { status: 403 })
        }

        const goals = await db.select()
            .from(userGoals)
            .where(eq(userGoals.userId, userId))

        return NextResponse.json({ goals })
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: err.status || 500 })
    }
}

export async function POST(req: NextRequest) {
    try {
        const { userId } = await requireAuth(req.headers)

        if (!config.features.goals) {
            return NextResponse.json({ error: 'Goals feature is disabled' }, { status: 403 })
        }

        const body = await req.json()
        const validated = CreateGoalSchema.parse(body)

        const [goal] = await db.insert(userGoals).values({
            userId,
            ...validated,
            startsOn: validated.startsOn ? new Date(validated.startsOn) : undefined,
            endsOn: validated.endsOn ? new Date(validated.endsOn) : undefined,
        }).returning()

        return NextResponse.json({ goal }, { status: 201 })
    } catch (err: any) {
        if (err.name === 'ZodError') {
            return NextResponse.json({ error: 'Validation failed', details: err.errors }, { status: 400 })
        }
        return NextResponse.json({ error: err.message }, { status: err.status || 500 })
    }
}
