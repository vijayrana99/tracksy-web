import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { requireAuth } from '@/lib/auth/middleware';
import { timeNotifications, notificationSettings } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export async function PUT(request: Request) {
  try {
    const authUser = await requireAuth(request.headers);
    const userId = authUser.userId;

    const body = await request.json();
    const notifications = body.notifications ?? [];
    const globalMessage = body.globalMessage;

    await db.delete(timeNotifications).where(eq(timeNotifications.userId, userId));

    if (notifications.length > 0) {
      await db.insert(timeNotifications).values(
        notifications.map((n: { domain: string; thresholdSeconds: number; customMessage?: string }) => ({
          userId,
          domain: n.domain,
          thresholdSeconds: n.thresholdSeconds,
          customMessage: n.customMessage ?? null,
        }))
      );
    }

    await db
      .insert(notificationSettings)
      .values({ userId, globalMessage: globalMessage ?? null })
      .onConflictDoUpdate({
        target: notificationSettings.userId,
        set: { globalMessage: globalMessage ?? null, updatedAt: new Date() },
      });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[settings/notifications] PUT error:', error);
    return NextResponse.json(
      { error: 'Failed to update notifications' },
      { status: 500 }
    );
  }
}
