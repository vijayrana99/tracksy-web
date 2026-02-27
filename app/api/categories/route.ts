import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { config } from '@/lib/config';
import { requireAuth } from '@/lib/auth/middleware';
import { siteCategories } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export async function GET(request: Request) {
  try {
    if (!config.features.siteCategories) {
      return NextResponse.json(
        { error: 'Site categories are disabled' },
        { status: 403 }
      );
    }

    const authUser = await requireAuth(request.headers);
    const userId = authUser.userId;

    const categories = await db
      .select({
        domain: siteCategories.domain,
        category: siteCategories.category,
      })
      .from(siteCategories)
      .where(eq(siteCategories.userId, userId));

    return NextResponse.json(categories);
  } catch (error) {
    console.error('[categories] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch categories' },
      { status: 500 }
    );
  }
}
