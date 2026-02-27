import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { config } from '@/lib/config';
import { requireAuth } from '@/lib/auth/middleware';
import { siteCategories } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ domain: string }> }
) {
  try {
    if (!config.features.siteCategories) {
      return NextResponse.json(
        { error: 'Site categories are disabled' },
        { status: 403 }
      );
    }

    const authUser = await requireAuth(request.headers);
    const userId = authUser.userId;
    const { domain } = await params;

    const body = await request.json();
    const { category } = body;

    if (!category) {
      return NextResponse.json(
        { error: 'Missing category' },
        { status: 400 }
      );
    }

    await db
      .insert(siteCategories)
      .values({ userId, domain, category })
      .onConflictDoUpdate({
        target: [siteCategories.userId, siteCategories.domain],
        set: { category, updatedAt: new Date() },
      });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[categories/domain] PUT error:', error);
    return NextResponse.json(
      { error: 'Failed to update category' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ domain: string }> }
) {
  try {
    if (!config.features.siteCategories) {
      return NextResponse.json(
        { error: 'Site categories are disabled' },
        { status: 403 }
      );
    }

    const authUser = await requireAuth(request.headers);
    const userId = authUser.userId;
    const { domain } = await params;

    await db
      .delete(siteCategories)
      .where(
        and(
          eq(siteCategories.userId, userId),
          eq(siteCategories.domain, domain)
        )
      );

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[categories/domain] DELETE error:', error);
    return NextResponse.json(
      { error: 'Failed to delete category' },
      { status: 500 }
    );
  }
}
