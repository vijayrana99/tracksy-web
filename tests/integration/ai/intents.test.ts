import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { GET, POST } from '@/app/api/ai/intents/route';
import { makeAuthRequest } from '../../helpers/request';
import { createTestUser, deleteTestUser } from '../../factories/user.factory';
import { createTestJWT } from '../../factories/token.factory';
import { db } from '@/lib/db/client';
import { sessionIntents, focusBlocks } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

let userId: string;
let token: string;

beforeAll(async () => {
    const { user } = await createTestUser();
    userId = user.id;
    token = await createTestJWT(userId, user.email);
});

afterAll(async () => {
    await deleteTestUser(userId);
});

describe('AI Intents Integration (AI-INTENT)', () => {
    it('AI-INTENT-001: creates a session intent successfully → 201', async () => {
        const payload = {
            intentText: 'Test Intent',
            targetDomain: 'github.com',
        };
        const req = makeAuthRequest('POST', '/api/ai/intents', token, {
            body: payload,
        });

        const res = await POST(req);
        const body = await res.json();

        expect(res.status).toBe(201);
        expect(body.intent.intentText).toBe('Test Intent');
        expect(body.intent.userId).toBe(userId);
    });

    it('AI-INTENT-002: links intent to a focus block → 201', async () => {
        // Create a focus block first
        const [block] = await db.insert(focusBlocks).values({
            userId,
            scheduledStart: new Date(),
            scheduledEnd: new Date(Date.now() + 3600000),
            label: 'Test Block',
        }).returning();

        const payload = {
            intentText: 'Focused Work',
            focusBlockId: block.id,
        };
        const req = makeAuthRequest('POST', '/api/ai/intents', token, {
            body: payload,
        });

        const res = await POST(req);
        const body = await res.json();

        expect(res.status).toBe(201);
        expect(body.intent.focusBlockId).toBe(block.id);
    });

    it('AI-INTENT-003: validation fails with empty intent → 400', async () => {
        const req = makeAuthRequest('POST', '/api/ai/intents', token, {
            body: { intentText: '' },
        });

        const res = await POST(req);
        expect(res.status).toBe(400);
    });

    it('AI-INTENT-004: validation fails with invalid category → 400', async () => {
        const req = makeAuthRequest('POST', '/api/ai/intents', token, {
            body: {
                intentText: 'Valid Text',
                targetCategory: 'invalid-cat'
            },
        });

        const res = await POST(req);
        expect(res.status).toBe(400);
    });

    it('AI-INTENT-005: fetches intents for user → 200', async () => {
        const req = makeAuthRequest('GET', '/api/ai/intents', token);
        const res = await GET(req);
        const body = await res.json();

        expect(res.status).toBe(200);
        expect(Array.isArray(body.intents)).toBe(true);
        expect(body.intents.length).toBeGreaterThan(0);
    });
});
