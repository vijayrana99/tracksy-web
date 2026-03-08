import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { requireAuth } from '@/lib/auth/middleware';
import { trackedSites, dailyActivity, userPreferences } from '@/lib/db/schema';
import { eq, and, desc, asc, like, sql, gte, lte } from 'drizzle-orm';

export async function GET(request: Request) {
  try {
    const authUser = await requireAuth(request.headers);
    const userId = authUser.userId;

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(200, Math.max(1, parseInt(searchParams.get('limit') || '50', 10)));
    const sort = searchParams.get('sort') || 'time';
    const q = searchParams.get('q') || '';
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    const offset = (page - 1) * limit;

    const [prefs] = await db.select().from(userPreferences).where(eq(userPreferences.userId, userId)).limit(1);
    const userTz = prefs?.timezone || 'UTC';

    let sites;
    let total;

    if (from && to) {
      const fromDate = new Date(from);
      const toDate = new Date(to);
      if (to.length <= 10) toDate.setHours(23, 59, 59, 999);

      const whereConditions = [
        eq(dailyActivity.userId, userId),
        gte(dailyActivity.date, fromDate),
        lte(dailyActivity.date, toDate)
      ];
      if (q) {
        whereConditions.push(like(dailyActivity.domain, `%${q}%`));
      }

      // Count unique domains in range
      const totalResult = await db
        .select({ count: sql`COUNT(DISTINCT ${dailyActivity.domain})`.as('count') })
        .from(dailyActivity)
        .where(and(...whereConditions));
      total = Number(totalResult[0]?.count) || 0;

      let orderBy;
      switch (sort) {
        case 'visits':
          orderBy = desc(sql`SUM(${dailyActivity.visitCount})`);
          break;
        case 'name':
          orderBy = asc(dailyActivity.domain);
          break;
        case 'time':
        default:
          orderBy = desc(sql`SUM(${dailyActivity.timeSeconds})`);
      }

      const sitesResult = await db
        .select({
          domain: dailyActivity.domain,
          totalSeconds: sql`SUM(${dailyActivity.timeSeconds})`.as('total_seconds'),
          totalVisits: sql`SUM(${dailyActivity.visitCount})`.as('total_visits'),
          firstSeen: sql`MIN(${dailyActivity.date} AT TIME ZONE 'UTC' AT TIME ZONE ${userTz})`.as('first_seen'),
          lastSeen: sql`MAX(${dailyActivity.date} AT TIME ZONE 'UTC' AT TIME ZONE ${userTz})`.as('last_seen'),
        })
        .from(dailyActivity)
        .where(and(...whereConditions))
        .groupBy(dailyActivity.domain)
        .orderBy(orderBy)
        .limit(limit)
        .offset(offset);

      sites = sitesResult.map(s => ({
        domain: s.domain,
        faviconUrl: `https://www.google.com/s2/favicons?domain=${s.domain}&sz=32`,
        totalSeconds: Number(s.totalSeconds),
        totalVisits: Number(s.totalVisits),
        firstSeen: s.firstSeen instanceof Date 
          ? s.firstSeen.toISOString() 
          : String(s.firstSeen),
        lastSeen: s.lastSeen instanceof Date 
          ? s.lastSeen.toISOString() 
          : String(s.lastSeen),
      }));
    } else {
      const whereConditions = [eq(trackedSites.userId, userId)];
      if (q) {
        whereConditions.push(like(trackedSites.domain, `%${q}%`));
      }

      const totalResult = await db
        .select({ count: sql`COUNT(*)`.as('count') })
        .from(trackedSites)
        .where(and(...whereConditions));
      total = Number(totalResult[0]?.count) || 0;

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

      const sitesResult = await db
        .select()
        .from(trackedSites)
        .where(and(...whereConditions))
        .orderBy(orderBy)
        .limit(limit)
        .offset(offset);

      sites = sitesResult.map(s => ({
        domain: s.domain,
        faviconUrl: s.faviconUrl,
        totalSeconds: s.totalSeconds,
        totalVisits: s.totalVisits,
        firstSeen: s.firstSeen instanceof Date 
          ? s.firstSeen.toISOString() 
          : String(s.firstSeen),
        lastSeen: s.lastSeen instanceof Date 
          ? s.lastSeen.toISOString() 
          : String(s.lastSeen),
      }));
    }

    return NextResponse.json({
      sites,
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
