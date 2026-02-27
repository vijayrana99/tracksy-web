import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { requireAuth } from '@/lib/auth/middleware';
import { syncDevices, refreshTokens } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ deviceId: string }> }
) {
  try {
    const authUser = await requireAuth(request.headers);
    const userId = authUser.userId;

    const { deviceId } = await params;

    const [device] = await db
      .select()
      .from(syncDevices)
      .where(
        and(
          eq(syncDevices.userId, userId),
          eq(syncDevices.deviceId, deviceId)
        )
      )
      .limit(1);

    if (!device) {
      return NextResponse.json(
        { error: 'Device not found' },
        { status: 404 }
      );
    }

    await db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(refreshTokens.userId, userId),
          eq(refreshTokens.deviceId, deviceId)
        )
      );

    await db
      .delete(syncDevices)
      .where(eq(syncDevices.id, device.id));

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[stats/devices/:deviceId] DELETE error:', error);
    return NextResponse.json(
      { error: 'Failed to delete device' },
      { status: 500 }
    );
  }
}
