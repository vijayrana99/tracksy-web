import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { requireAuth } from '@/lib/auth/middleware';
import { dayAnnotations } from '@/lib/db/schema';
import { and, eq } from 'drizzle-orm';

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ date: string }> }
) {
  try {
    const authUser = await requireAuth(request.headers);
    const userId = authUser.userId;
    const { date: dateStr } = await params;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return NextResponse.json({ error: 'Invalid date format' }, { status: 400 });
    }

    const date = new Date(dateStr);
    date.setHours(12, 0, 0, 0);

    await db
      .delete(dayAnnotations)
      .where(
        and(
          eq(dayAnnotations.userId, userId),
          eq(dayAnnotations.date, date)
        )
      );

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[annotations/date] DELETE error:', error);
    return NextResponse.json(
      { error: 'Failed to delete annotation' },
      { status: 500 }
    );
  }
}
