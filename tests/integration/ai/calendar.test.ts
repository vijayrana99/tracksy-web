import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { POST as syncPOST } from '@/app/api/sync/route';
import { POST as calendarSyncPOST } from '@/app/api/ai/calendar/sync/route';
import { makeAuthRequest } from '../../helpers/request';
import { createTestUser, deleteTestUser } from '../../factories/user.factory';
import { createTestJWT } from '../../factories/token.factory';
import { db } from '@/lib/db/client';
import { syncDevices, aiSuggestions } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

let userId: string;
let token: string;
const deviceId = 'cal-test-device';

beforeAll(async () => {
    const { user } = await createTestUser();
    userId = user.id;
    token = await createTestJWT(userId, user.email);

    await db.insert(syncDevices).values({
        userId,
        deviceId,
        deviceName: 'Cal Test Device',
    });
});

afterAll(async () => {
    await deleteTestUser(userId);
});

describe('Calendar AI Nudges (AI-CAL)', () => {
    it('AI-CAL-001: triggers IN_MEETING_DISTRACTION when on twitter during meeting → 200', async () => {
        // 1. Trigger calendar sync (mocked)
        const calReq = makeAuthRequest('POST', '/api/ai/calendar/sync', token);
        const calRes = await calendarSyncPOST(calReq);
        expect(calRes.status).toBe(200);

        // 2. Perform a sync with a distracting domain
        const activity = [
            { domain: 'twitter.com', date: new Date(), timeSeconds: 60, visitCount: 1 }
        ];
        const syncReq = makeAuthRequest('POST', '/api/sync', token, {
            body: { deviceId, dailyActivity: activity },
        });
        syncReq.headers.set('X-Device-Id', deviceId);

        const syncRes = await syncPOST(syncReq);
        const syncBody = await syncRes.json();

        expect(syncRes.status).toBe(200);
        expect(syncBody.suggestionGenerated).toBe(true);

        // 3. Verify suggestion in DB
        const [suggestion] = await db.select()
            .from(aiSuggestions)
            .where(and(eq(aiSuggestions.userId, userId), eq(aiSuggestions.ruleId, 'IN_MEETING_DISTRACTION')))
            .limit(1);

        expect(suggestion).toBeDefined();
        expect(suggestion.triggerDomain).toBe('twitter.com');
        expect(suggestion.title).toContain('In a meeting?');
    });
});
