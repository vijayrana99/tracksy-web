import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { focusBlocks } from '@/lib/db/schema';
import { eq, and, notInArray } from 'drizzle-orm';
import { requireAuth } from '@/lib/auth/middleware';
import { UpdateFocusBlockSchema } from '@/lib/validators';
import { config } from '@/lib/config';

const VALID_TRANSITIONS: Record<string, string[]> = {
  scheduled: ['active', 'cancelled'],
  active: ['paused', 'completed', 'cancelled'],
  paused: ['active', 'cancelled'],
};

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    if (!config.features.focusBlocks) {
      return NextResponse.json({ error: 'Focus blocks feature is disabled' }, { status: 403 });
    }

    const { userId } = await requireAuth(req.headers);
    const { id } = await params;
    const body = await req.json();

    const [current] = await db
      .select({ status: focusBlocks.status })
      .from(focusBlocks)
      .where(and(eq(focusBlocks.id, id), eq(focusBlocks.userId, userId)))
      .limit(1);

    if (!current) {
      return NextResponse.json({ error: 'Focus block not found' }, { status: 404 });
    }

    if (body.status) {
      const allowed = VALID_TRANSITIONS[current.status] ?? [];
      if (!allowed.includes(body.status)) {
        return NextResponse.json({
          error: `Invalid status transition: ${current.status} → ${body.status}`,
          allowed,
        }, { status: 400 });
      }
    }

    const validated = UpdateFocusBlockSchema.parse(body);

    const updateData: Record<string, unknown> = {
      updatedAt: new Date(),
    };

    if (validated.label) updateData.label = validated.label;
    if (validated.blockedDomains) updateData.blockedDomains = validated.blockedDomains;
    if (validated.blockedCategories) updateData.blockedCategories = validated.blockedCategories;
    if (validated.enabled !== undefined) updateData.enabled = validated.enabled;
    if (validated.status) updateData.status = validated.status;

    if (validated.scheduledStart) updateData.scheduledStart = new Date(validated.scheduledStart);
    if (validated.scheduledEnd) updateData.scheduledEnd = new Date(validated.scheduledEnd);

    if (body.status === 'active' && current.status === 'scheduled') {
      updateData.actualStart = new Date();
    }
    if (body.status === 'completed' || body.status === 'cancelled') {
      updateData.actualEnd = new Date();
    }

    const [block] = await db
      .update(focusBlocks)
      .set(updateData)
      .where(and(eq(focusBlocks.id, id), eq(focusBlocks.userId, userId)))
      .returning();

    return NextResponse.json({ block });
  } catch (err: any) {
    if (err.name === 'ZodError') {
      return NextResponse.json({ error: 'Validation failed', details: err.errors }, { status: 400 });
    }
    return NextResponse.json({ error: err.message }, { status: err.status || 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    if (!config.features.focusBlocks) {
      return NextResponse.json({ error: 'Focus blocks feature is disabled' }, { status: 403 });
    }

    const { userId } = await requireAuth(req.headers);
    const { id } = await params;

    const [updated] = await db
      .update(focusBlocks)
      .set({ status: 'cancelled', updatedAt: new Date() })
      .where(
        and(
          eq(focusBlocks.id, id),
          eq(focusBlocks.userId, userId),
          notInArray(focusBlocks.status, ['completed', 'cancelled'])
        )
      )
      .returning({ id: focusBlocks.id });

    if (!updated) {
      return NextResponse.json(
        { error: 'Focus block not found or already cancelled' },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: err.status || 500 });
  }
}
