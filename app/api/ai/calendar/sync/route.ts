import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { calendarIntegrations } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { requireAuth } from '@/lib/auth/middleware';
import { syncCalendar, createMockIntegration } from '@/lib/services/calendar';
import { config } from '@/lib/config';

export async function POST(req: Request) {
    try {
        const { userId } = await requireAuth(req.headers);

        if (!config.features.calendarSync) {
            return NextResponse.json({ error: 'Calendar sync feature is disabled' }, { status: 403 });
        }

        // For testing purposes, if no integration exists, create a mock one
        let [integration] = await db.select()
            .from(calendarIntegrations)
            .where(eq(calendarIntegrations.userId, userId))
            .limit(1);

        if (!integration) {
            integration = await createMockIntegration(userId, 'test-calendar@example.com');
        }

        await syncCalendar(userId, integration.id);

        return NextResponse.json({ ok: true, integrationId: integration.id });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: err.status || 500 });
    }
}
