import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { config } from '@/lib/config';
import { requireAuth } from '@/lib/auth/middleware';
import { siteCategories } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { cleanDomain } from '@/lib/utils/domain';

const VALID_CATEGORIES = [
  'Work', 'Entertainment', 'Social', 'Education',
  'News', 'Shopping', 'Health', 'Other'
] as const;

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
    const { domain: rawDomain } = await params;
    const domain = cleanDomain(rawDomain);

    const body = await request.json();
    const { category } = body;

    if (!domain) {
      return NextResponse.json({ error: 'Invalid domain' }, { status: 400 });
    }

    if (!category || !VALID_CATEGORIES.includes(category)) {
      return NextResponse.json({
        error: `category must be one of: ${VALID_CATEGORIES.join(', ')}`
      }, { status: 400 });
    }

    await db
      .insert(siteCategories)
      .values({
        userId,
        domain,
        category,
        isCustom: true,
        source: 'user',
      })
      .onConflictDoUpdate({
        target: [siteCategories.userId, siteCategories.domain],
        set: {
          category,
          isCustom: true,
          source: 'user',
          updatedAt: new Date(),
        },
      });

    return NextResponse.json({ ok: true, domain, category });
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
    const { domain: rawDomain } = await params;
    const domain = cleanDomain(rawDomain);

    if (!domain) {
      return NextResponse.json({ error: 'Invalid domain' }, { status: 400 });
    }

    await db
      .delete(siteCategories)
      .where(
        and(
          eq(siteCategories.userId, userId),
          eq(siteCategories.domain, domain),
          eq(siteCategories.isCustom, true)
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
