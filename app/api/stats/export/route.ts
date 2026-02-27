import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { config } from '@/lib/config';
import { requireAuth } from '@/lib/auth/middleware';
import { dailyActivity, trackedSites } from '@/lib/db/schema';
import { eq, and, gte, lte, sql } from 'drizzle-orm';

export async function GET(request: Request) {
  try {
    if (!config.features.dataExport) {
      return NextResponse.json(
        { error: 'Data export is disabled' },
        { status: 403 }
      );
    }

    const authUser = await requireAuth(request.headers);
    const userId = authUser.userId;

    const { searchParams } = new URL(request.url);
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    const format = searchParams.get('format') || 'json';

    if (!from || !to) {
      return NextResponse.json(
        { error: 'Missing from or to query parameters' },
        { status: 400 }
      );
    }

    const fromDate = new Date(from);
    const toDate = new Date(to);

    const data = await db
      .select({
        domain: dailyActivity.domain,
        date: sql`DATE(${dailyActivity.date})`.as('date'),
        timeSeconds: dailyActivity.timeSeconds,
        visitCount: dailyActivity.visitCount,
      })
      .from(dailyActivity)
      .where(
        and(
          eq(dailyActivity.userId, userId),
          gte(dailyActivity.date, fromDate),
          lte(dailyActivity.date, toDate)
        )
      )
      .orderBy(sql`DATE(${dailyActivity.date})`, dailyActivity.domain);

    const formattedData = data.map(d => ({
      domain: d.domain,
      date: d.date instanceof Date ? d.date.toISOString().split('T')[0] : d.date,
      timeSeconds: d.timeSeconds,
      visitCount: d.visitCount,
    }));

    if (format === 'csv') {
      const headers = ['domain', 'date', 'timeSeconds', 'visitCount'];
      const csvRows = [headers.join(',')];
      for (const row of formattedData) {
        csvRows.push([row.domain, row.date, row.timeSeconds, row.visitCount].join(','));
      }
      const csv = csvRows.join('\n');

      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="tracksy-export-${from}-${to}.csv"`,
        },
      });
    }

    return NextResponse.json(formattedData);
  } catch (error) {
    console.error('[stats/export] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to export data' },
      { status: 500 }
    );
  }
}
