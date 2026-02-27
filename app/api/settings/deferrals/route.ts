import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { requireAuth } from '@/lib/auth/middleware';
import { blockDeferrals } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export async function PUT(request: Request) {
  try {
    const authUser = await requireAuth(request.headers);
    const userId = authUser.userId;

    const body = await request.json();
    const deferrals = body.deferrals ?? [];

    await db.delete(blockDeferrals).where(eq(blockDeferrals.userId, userId));

    if (deferrals.length > 0) {
      await db.insert(blockDeferrals).values(
        deferrals.map((d: { domain: string; deferredUntil: Date }) => ({
          userId,
          domain: d.domain,
          deferredUntil: new Date(d.deferredUntil),
        }))
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[settings/deferrals] PUT error:', error);
    return NextResponse.json(
      { error: 'Failed to update deferrals' },
      { status: 500 }
    );
  }
}
