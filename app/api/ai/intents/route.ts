import { NextResponse } from 'next/server'
import { db } from '@/lib/db/client'
import { sessionIntents } from '@/lib/db/schema'
import { eq, desc } from 'drizzle-orm'
import { requireAuth } from '@/lib/auth/middleware'
import { CreateIntentSchema } from '@/lib/validators'
import { config } from '@/lib/config'

export async function GET(req: Request) {
    try {
        const { userId } = await requireAuth(req.headers)

        if (!config.features.sessionIntents) {
            return NextResponse.json({ error: 'Session Intents feature is disabled' }, { status: 403 })
        }

        const intents = await db.select()
            .from(sessionIntents)
            .where(eq(sessionIntents.userId, userId))
            .orderBy(desc(sessionIntents.createdAt))
            .limit(50)

        return NextResponse.json({ intents })
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: err.status || 500 })
    }
}

export async function POST(req: Request) {
    try {
        const { userId } = await requireAuth(req.headers)

        if (!config.features.sessionIntents) {
            return NextResponse.json({ error: 'Session Intents feature is disabled' }, { status: 403 })
        }

        const body = await req.json()
        const validated = CreateIntentSchema.parse(body)

        const [intent] = await db.insert(sessionIntents).values({
            userId,
            ...validated,
        }).returning()

        return NextResponse.json({ intent }, { status: 201 })
    } catch (err: any) {
        if (err.name === 'ZodError') {
            return NextResponse.json({ error: 'Validation failed', details: err.errors }, { status: 400 })
        }
        return NextResponse.json({ error: err.message }, { status: err.status || 500 })
    }
}
