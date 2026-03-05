import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db/client'
import { focusBlocks } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { requireAuth } from '@/lib/auth/middleware'
import { UpdateFocusBlockSchema } from '@/lib/validators'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { userId } = await requireAuth(req.headers)
        const { id } = await params
        const body = await req.json()
        const validated = UpdateFocusBlockSchema.parse(body)

        // Convert ISO strings back to Date objects for Drizzle
        const updateData: any = { ...validated }
        if (validated.scheduledStart) updateData.scheduledStart = new Date(validated.scheduledStart)
        if (validated.scheduledEnd) updateData.scheduledEnd = new Date(validated.scheduledEnd)
        if (validated.actualStart) updateData.actualStart = new Date(validated.actualStart)
        if (validated.actualEnd) updateData.actualEnd = new Date(validated.actualEnd)

        const [block] = await db.update(focusBlocks)
            .set(updateData)
            .where(and(eq(focusBlocks.id, id), eq(focusBlocks.userId, userId)))
            .returning()

        if (!block) {
            return NextResponse.json({ error: 'Focus block not found' }, { status: 404 })
        }

        return NextResponse.json({ block })
    } catch (err: any) {
        if (err.name === 'ZodError') {
            return NextResponse.json({ error: 'Validation failed', details: err.errors }, { status: 400 })
        }
        return NextResponse.json({ error: err.message }, { status: err.status || 500 })
    }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { userId } = await requireAuth(req.headers)
        const { id } = await params

        const [deleted] = await db.delete(focusBlocks)
            .where(and(eq(focusBlocks.id, id), eq(focusBlocks.userId, userId)))
            .returning()

        if (!deleted) {
            return NextResponse.json({ error: 'Focus block not found' }, { status: 404 })
        }

        return NextResponse.json({ success: true })
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: err.status || 500 })
    }
}
