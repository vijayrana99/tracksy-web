import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { config } from '@/lib/config';
import { requireAuth } from '@/lib/auth/middleware';
import { pomodoroSessions } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!config.features.pomodoroSessions) {
      return NextResponse.json(
        { error: 'Pomodoro sessions are disabled' },
        { status: 403 }
      );
    }

    const authUser = await requireAuth(request.headers);
    const userId = authUser.userId;
    const { id } = await params;

    const body = await request.json();
    const { endedAt, cyclesCompleted, status } = body;

    const updateData: Record<string, unknown> = {};
    if (endedAt !== undefined) updateData.endedAt = new Date(endedAt);
    if (cyclesCompleted !== undefined) updateData.cyclesCompleted = cyclesCompleted;
    if (status !== undefined) updateData.status = status;

    const result = await db
      .update(pomodoroSessions)
      .set(updateData)
      .where(
        and(
          eq(pomodoroSessions.id, id),
          eq(pomodoroSessions.userId, userId)
        )
      );

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[pomodoro/sessions/id] PATCH error:', error);
    return NextResponse.json(
      { error: 'Failed to update session' },
      { status: 500 }
    );
  }
}
