import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { requireAuth } from '@/lib/auth/middleware';
import { trackedSites } from '@/lib/db/schema';
import { eq, and, desc, asc, like, sql } from 'drizzle-orm';

export async function GET(request: Request) {
  try {
    const authUser = await requireAuth(request.headers);
    const userId = authUser.userId;

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(200, Math.max(1, parseInt(searchParams.get('limit') || '50', 10)));
    const sort = searchParams.get('sort') || 'time';
    const q = searchParams.get('q') || '';

    const offset = (page - 1) * limit;

    const whereConditions = [eq(trackedSites.userId, userId)];
    if (q) {
      whereConditions.push(like(trackedSites.domain, `%${q}%`));
    }

    const totalResult = await db
      .select({ count: sql`COUNT(*)`.as('count') })
      .from(trackedSites)
      .where(eq(trackedSites.userId, userId));

    const total = Number(totalResult[0]?.count) || 0;

    let orderBy;
    switch (sort) {
      case 'visits':
        orderBy = desc(trackedSites.totalVisits);
        break;
      case 'name':
        orderBy = asc(trackedSites.domain);
        break;
      case 'time':
      default:
        orderBy = desc(trackedSites.totalSeconds);
    }

    const sites = await db
      .select()
      .from(trackedSites)
      .where(and(...whereConditions))
      .orderBy(orderBy)
      .limit(limit)
      .offset(offset);

    return NextResponse.json({
      sites: sites.map(s => ({
        domain: s.domain,
        faviconUrl: s.faviconUrl,
        totalSeconds: s.totalSeconds,
        totalVisits: s.totalVisits,
        firstSeen: s.firstSeen.toISOString(),
        lastSeen: s.lastSeen.toISOString(),
      })),
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error('[stats/sites] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch sites' },
      { status: 500 }
    );
  }
}
