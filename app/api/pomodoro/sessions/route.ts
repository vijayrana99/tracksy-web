import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { config } from '@/lib/config';
import { requireAuth } from '@/lib/auth/middleware';
import { pomodoroSessions } from '@/lib/db/schema';
import { eq, and, gte, lte } from 'drizzle-orm';

export async function POST(request: Request) {
  try {
    if (!config.features.pomodoroSessions) {
      return NextResponse.json(
        { error: 'Pomodoro sessions are disabled' },
        { status: 403 }
      );
    }

    const authUser = await requireAuth(request.headers);
    const userId = authUser.userId;

    const body = await request.json();
    const { startedAt, cyclesTarget, workSeconds, restSeconds } = body;

    if (!startedAt) {
      return NextResponse.json(
        { error: 'Missing startedAt' },
        { status: 400 }
      );
    }

    const [session] = await db
      .insert(pomodoroSessions)
      .values({
        userId,
        startedAt: new Date(startedAt),
        cyclesTarget: cyclesTarget ?? 4,
        workSeconds: workSeconds ?? 1500,
        restSeconds: restSeconds ?? 300,
        status: 'active',
      })
      .returning();

    return NextResponse.json(session);
  } catch (error) {
    console.error('[pomodoro/sessions] POST error:', error);
    return NextResponse.json(
      { error: 'Failed to create session' },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  try {
    if (!config.features.pomodoroSessions) {
      return NextResponse.json(
        { error: 'Pomodoro sessions are disabled' },
        { status: 403 }
      );
    }

    const authUser = await requireAuth(request.headers);
    const userId = authUser.userId;

    const { searchParams } = new URL(request.url);
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    if (!from || !to) {
      return NextResponse.json(
        { error: 'Missing from or to query parameters' },
        { status: 400 }
      );
    }

    const fromDate = new Date(from);
    const toDate = new Date(to);

    const sessions = await db
      .select()
      .from(pomodoroSessions)
      .where(
        and(
          eq(pomodoroSessions.userId, userId),
          gte(pomodoroSessions.startedAt, fromDate),
          lte(pomodoroSessions.startedAt, toDate)
        )
      )
      .orderBy(pomodoroSessions.startedAt);

    return NextResponse.json(sessions);
  } catch (error) {
    console.error('[pomodoro/sessions] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch sessions' },
      { status: 500 }
    );
  }
}
