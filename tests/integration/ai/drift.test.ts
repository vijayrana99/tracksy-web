import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { POST as syncPOST } from '@/app/api/sync/route';
import { POST as focusBlockPOST } from '@/app/api/focus/blocks/route';
import { POST as intentPOST } from '@/app/api/ai/intents/route';
import { makeAuthRequest } from '../../helpers/request';
import { createTestUser, deleteTestUser } from '../../factories/user.factory';
import { createTestJWT } from '../../factories/token.factory';
import { db } from '@/lib/db/client';
import { syncDevices, aiSuggestions } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

let userId: string;
let token: string;
const deviceId = 'drift-test-device';

beforeAll(async () => {
    const { user } = await createTestUser();
    userId = user.id;
    token = await createTestJWT(userId, user.email);

    await db.insert(syncDevices).values({
        userId,
        deviceId,
        deviceName: 'Drift Test Device',
    });
});

afterAll(async () => {
    await deleteTestUser(userId);
});

describe('Focus Drift AI Nudges (AI-DRIFT)', () => {
    it('AI-DRIFT-001: triggers FOCUS_BLOCK_ACTIVE_DRIFT when on blocked domain with intent → 200', async () => {
        // 1. Create a Focus Block with a blocked domain
        const blockReq = makeAuthRequest('POST', '/api/focus/blocks', token, {
            body: {
                label: 'Coding Session',
                scheduledStart: new Date().toISOString(),
                scheduledEnd: new Date(Date.now() + 3600000).toISOString(),
                blockedDomains: ['facebook.com']
            }
        });
        const blockRes = await focusBlockPOST(blockReq);
        const { block } = await blockRes.json();

        // 2. Create an Intent for this block
        const intentReq = makeAuthRequest('POST', '/api/ai/intents', token, {
            body: {
                intentText: 'Build AI features',
                focusBlockId: block.id
            }
        });
        await intentPOST(intentReq);

        // 3. Perform a sync with the blocked domain
        const activity = [
            { domain: 'facebook.com', date: new Date(), timeSeconds: 60, visitCount: 1 }
        ];
        const syncReq = makeAuthRequest('POST', '/api/sync', token, {
            body: { deviceId, dailyActivity: activity },
        });
        syncReq.headers.set('X-Device-Id', deviceId);

        const syncRes = await syncPOST(syncReq);
        const syncBody = await syncRes.json();

        expect(syncRes.status).toBe(200);
        expect(syncBody.suggestionGenerated).toBe(true);

        // 4. Verify suggestion in DB
        const [suggestion] = await db.select()
            .from(aiSuggestions)
            .where(and(eq(aiSuggestions.userId, userId), eq(aiSuggestions.ruleId, 'FOCUS_BLOCK_ACTIVE_DRIFT')))
            .limit(1);

        expect(suggestion).toBeDefined();
        expect(suggestion.body).toContain('Build AI features');
        expect(suggestion.body).toContain('facebook.com');
    });
});
