import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { requireAuth } from '@/lib/auth/middleware';
import {
  trackedSites,
  dailyActivity,
  activityIntervals,
  hourlyActivity,
  pomodoroSessions,
} from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export async function DELETE(request: Request) {
  try {
    const authUser = await requireAuth(request.headers);
    const userId = authUser.userId;

    await db.delete(trackedSites).where(eq(trackedSites.userId, userId));
    await db.delete(dailyActivity).where(eq(dailyActivity.userId, userId));
    await db.delete(activityIntervals).where(eq(activityIntervals.userId, userId));
    await db.delete(hourlyActivity).where(eq(hourlyActivity.userId, userId));
    await db.delete(pomodoroSessions).where(eq(pomodoroSessions.userId, userId));

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[stats/data] DELETE error:', error);
    return NextResponse.json(
      { error: 'Failed to delete data' },
      { status: 500 }
    );
  }
}
