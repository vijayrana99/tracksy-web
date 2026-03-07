import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { requireAuth } from '@/lib/auth/middleware';
import { dayAnnotations } from '@/lib/db/schema';
import { and, gte, lte, eq } from 'drizzle-orm';

export async function GET(request: Request) {
  try {
    const authUser = await requireAuth(request.headers);
    const userId = authUser.userId;

    const { searchParams } = new URL(request.url);
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    if (!from || !to) {
      return NextResponse.json({ error: 'from and to are required' }, { status: 400 });
    }

    const fromDate = new Date(from);
    const toDate = new Date(to);

    const result = await db
      .select({
        date: dayAnnotations.date,
        noteText: dayAnnotations.noteText,
        updatedAt: dayAnnotations.updatedAt,
      })
      .from(dayAnnotations)
      .where(
        and(
          eq(dayAnnotations.userId, userId),
          gte(dayAnnotations.date, fromDate),
          lte(dayAnnotations.date, toDate)
        )
      )
      .orderBy(dayAnnotations.date);

    return NextResponse.json({
      annotations: result.map(r => ({
        date: r.date instanceof Date ? r.date.toISOString().split('T')[0] : r.date,
        noteText: r.noteText,
        updatedAt: r.updatedAt,
      })),
    });
  } catch (error) {
    console.error('[annotations] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch annotations' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const authUser = await requireAuth(request.headers);
    const userId = authUser.userId;

    const body = await request.json();

    if (!body.date || !body.noteText) {
      return NextResponse.json({ error: 'date and noteText are required' }, { status: 400 });
    }

    if (body.noteText.length > 200) {
      return NextResponse.json({ error: 'noteText exceeds 200 characters' }, { status: 400 });
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.date)) {
      return NextResponse.json({ error: 'date must be YYYY-MM-DD' }, { status: 400 });
    }

    const date = new Date(body.date);
    date.setHours(12, 0, 0, 0);

    const [result] = await db
      .insert(dayAnnotations)
      .values({
        userId,
        date,
        noteText: body.noteText,
      })
      .onConflictDoUpdate({
        target: [dayAnnotations.userId, dayAnnotations.date],
        set: {
          noteText: body.noteText,
          updatedAt: new Date(),
        },
      })
      .returning({
        date: dayAnnotations.date,
        noteText: dayAnnotations.noteText,
        updatedAt: dayAnnotations.updatedAt,
      });

    return NextResponse.json({
      annotation: {
        date: result.date instanceof Date ? result.date.toISOString().split('T')[0] : result.date,
        noteText: result.noteText,
        updatedAt: result.updatedAt,
      },
    }, { status: 201 });
  } catch (error) {
    console.error('[annotations] POST error:', error);
    return NextResponse.json(
      { error: 'Failed to create annotation' },
      { status: 500 }
    );
  }
}
