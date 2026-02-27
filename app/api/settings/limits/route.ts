import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { requireAuth } from '@/lib/auth/middleware';
import { timeRestrictions } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export async function PUT(request: Request) {
  try {
    const authUser = await requireAuth(request.headers);
    const userId = authUser.userId;

    const body = await request.json();
    const restrictions = body.restrictions ?? [];

    await db.delete(timeRestrictions).where(eq(timeRestrictions.userId, userId));

    if (restrictions.length > 0) {
      await db.insert(timeRestrictions).values(
        restrictions.map((r: { domain: string; limitSeconds: number }) => ({
          userId,
          domain: r.domain,
          limitSeconds: r.limitSeconds,
        }))
      );
    }

    return NextResponse.json({
      ok: true,
      count: restrictions.length,
    });
  } catch (error) {
    console.error('[settings/limits] PUT error:', error);
    return NextResponse.json(
      { error: 'Failed to update time restrictions' },
      { status: 500 }
    );
  }
}
