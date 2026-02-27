import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { requireAuth } from '@/lib/auth/middleware';
import { pomodoroSettings } from '@/lib/db/schema';

export async function PUT(request: Request) {
  try {
    const authUser = await requireAuth(request.headers);
    const userId = authUser.userId;

    const body = await request.json();
    const data = {
      ...(body.isEnabled !== undefined && { isEnabled: body.isEnabled }),
      ...(body.workSeconds !== undefined && { workSeconds: body.workSeconds }),
      ...(body.restSeconds !== undefined && { restSeconds: body.restSeconds }),
      ...(body.frequency !== undefined && { frequency: body.frequency }),
      ...(body.soundAfterWork !== undefined && { soundAfterWork: body.soundAfterWork }),
      ...(body.soundAfterRest !== undefined && { soundAfterRest: body.soundAfterRest }),
      ...(body.soundAfterFinish !== undefined && { soundAfterFinish: body.soundAfterFinish }),
    };

    const [result] = await db
      .insert(pomodoroSettings)
      .values({ userId, ...data })
      .onConflictDoUpdate({
        target: pomodoroSettings.userId,
        set: { ...data, updatedAt: new Date() },
      })
      .returning({ updatedAt: pomodoroSettings.updatedAt });

    return NextResponse.json({
      ok: true,
      updatedAt: result.updatedAt.toISOString(),
    });
  } catch (error) {
    console.error('[settings/pomodoro] PUT error:', error);
    return NextResponse.json(
      { error: 'Failed to update pomodoro settings' },
      { status: 500 }
    );
  }
}
