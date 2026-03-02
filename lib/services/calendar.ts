import { db } from '@/lib/db/client';
import { calendarIntegrations, calendarEvents } from '@/lib/db/schema';
import { encrypt, decrypt } from '@/lib/crypto';
import { eq } from 'drizzle-orm';

/**
 * Syncs calendar events for a given integration.
 * For Phase 2, this uses a mock implementation.
 */
export async function syncCalendar(userId: string, integrationId: string): Promise<void> {
    const [integration] = await db.select()
        .from(calendarIntegrations)
        .where(eq(calendarIntegrations.id, integrationId))
        .limit(1);

    if (!integration) throw new Error('Integration not found');

    // In a real app, we'd use the decrypted token to fetch from Google/Outlook
    // const accessToken = decrypt(integration.encryptedAccessToken);

    // Mocking the fetch from external provider
    // Create a "Busy" event that started 5 mins ago and ends in 25 mins
    const now = new Date();
    const fiveMinsAgo = new Date(now.getTime() - 5 * 1000 * 60);
    const twentyFiveMinsLater = new Date(now.getTime() + 25 * 1000 * 60);

    const mockEvents = [
        {
            providerEventId: 'mock-event-' + Date.now(),
            startsAt: fiveMinsAgo,
            endsAt: twentyFiveMinsLater,
            isBusy: true
        }
    ];

    // Clean up old mock events to avoid cluttering during testing
    await db.delete(calendarEvents).where(eq(calendarEvents.integrationId, integrationId));

    for (const event of mockEvents) {
        await db.insert(calendarEvents).values({
            userId,
            integrationId,
            ...event
        });
    }

    await db.update(calendarIntegrations)
        .set({ lastSyncedAt: new Date() })
        .where(eq(calendarIntegrations.id, integrationId));
}

/**
 * Creates a mock calendar integration for testing.
 */
export async function createMockIntegration(userId: string, email: string): Promise<any> {
    const [integration] = await db.insert(calendarIntegrations).values({
        userId,
        provider: 'google',
        email,
        encryptedAccessToken: encrypt('mock-access-token'),
        encryptedRefreshToken: encrypt('mock-refresh-token'),
        tokenExpiresAt: new Date(Date.now() + 3600000),
    }).returning();

    return integration;
}
