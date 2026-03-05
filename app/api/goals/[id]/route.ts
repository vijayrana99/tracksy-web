import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db/client'
import { userGoals } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { requireAuth } from '@/lib/auth/middleware'
import { config } from '@/lib/config'
import { CreateGoalSchema, BaseCreateGoalSchema } from '@/lib/validators'

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { userId } = await requireAuth(req.headers)
        const { id } = await params

        const [goal] = await db.select()
            .from(userGoals)
            .where(and(eq(userGoals.id, id), eq(userGoals.userId, userId)))

        if (!goal) {
            return NextResponse.json({ error: 'Goal not found' }, { status: 404 })
        }

        return NextResponse.json(goal)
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

        if (!config.features.goals) {
            return NextResponse.json({ error: 'Goals feature is disabled' }, { status: 403 })
        }

        const { id } = await params
        const body = await req.json()
        console.log('[API Goals PATCH] Received body:', JSON.stringify(body, null, 2))
        const parsed = BaseCreateGoalSchema.partial().parse(body)
        console.log('[API Goals PATCH] Parsed result:', JSON.stringify(parsed, null, 2))

        // Ensure the goal belongs to the user
        const [existing] = await db.select()
            .from(userGoals)
            .where(and(eq(userGoals.id, id), eq(userGoals.userId, userId)))

        if (!existing) {
            return NextResponse.json({ error: 'Goal not found' }, { status: 404 })
        }

        await db.update(userGoals)
            .set({
                ...parsed,
                updatedAt: new Date(),
            })
            .where(eq(userGoals.id, id))

        return NextResponse.json({ ok: true })
    } catch (err: any) {
        console.error('[API Goals PATCH] Error:', err)
        if (err.name === 'ZodError') {
            console.error('[API Goals PATCH] Zod errors:', JSON.stringify(err.errors, null, 2))
            return NextResponse.json({ error: 'Validation failed', details: err.errors }, { status: 400 })
        }
        return NextResponse.json({ error: err.message }, { status: err.status || 500 })
    }
}

export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { userId } = await requireAuth(req.headers)
        const { id } = await params

        if (!config.features.goals) {
            return NextResponse.json({ error: 'Goals feature is disabled' }, { status: 403 })
        }

        const [goal] = await db.select()
            .from(userGoals)
            .where(and(eq(userGoals.id, id), eq(userGoals.userId, userId)))

        if (!goal) {
            return NextResponse.json({ error: 'Goal not found' }, { status: 404 })
        }

        await db.delete(userGoals).where(eq(userGoals.id, id))

        return NextResponse.json({ ok: true })
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: err.status || 500 })
    }
}
