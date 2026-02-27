import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { requireAuth } from '@/lib/auth/middleware';
import { blockedDomains } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export async function PUT(request: Request) {
  try {
    const authUser = await requireAuth(request.headers);
    const userId = authUser.userId;

    const body = await request.json();
    const domains = body.domains ?? [];

    await db.delete(blockedDomains).where(eq(blockedDomains.userId, userId));

    if (domains.length > 0) {
      await db.insert(blockedDomains).values(
        domains.map((domain: string) => ({ userId, domain }))
      );
    }

    return NextResponse.json({
      ok: true,
      count: domains.length,
    });
  } catch (error) {
    console.error('[settings/blocked] PUT error:', error);
    return NextResponse.json(
      { error: 'Failed to update blocked domains' },
      { status: 500 }
    );
  }
}
