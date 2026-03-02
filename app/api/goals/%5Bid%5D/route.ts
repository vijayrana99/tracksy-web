import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db/client'
import { userGoals } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { requireAuth } from '@/lib/auth/middleware'
import { config } from '@/lib/config'

export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id } = await params
    try {
        const { userId } = await requireAuth(req.headers)

        if (!config.features.goals) {
            return NextResponse.json({ error: 'Goals feature is disabled' }, { status: 403 })
        }

        // Ensure the goal belongs to the user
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
