/**
 * FOCUS: Focus Blocks Integration Tests
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { GET, POST } from '@/app/api/focus/blocks/route';
import { GET as nextGET } from '@/app/api/focus/blocks/next/route';
import { PATCH, DELETE } from '@/app/api/focus/blocks/[id]/route';
import { makeAuthRequest } from '../../helpers/request';
import { createTestUser, deleteTestUser } from '../../factories/user.factory';
import { createTestJWT } from '../../factories/token.factory';
import { db } from '@/lib/db/client';
import { focusBlocks } from '@/lib/db/schema';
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

describe('Focus Blocks (FOCUS)', () => {
    describe('POST /api/focus/blocks', () => {
        it('FOCUS-001: create focus block → 201', async () => {
            const start = new Date(Date.now() + 3600000).toISOString();
            const end = new Date(Date.now() + 7200000).toISOString();
            
            const req = makeAuthRequest('POST', '/api/focus/blocks', token, {
                body: { label: 'Deep Work', scheduledStart: start, scheduledEnd: end, blockedDomains: ['twitter.com'], enabled: true, recurrence: 'daily' },
            });
            const res = await POST(req);
            const body = await res.json();

            expect(res.status).toBe(201);
            expect(body.block).toHaveProperty('id');
        });

        it('FOCUS-002: missing scheduledStart → 400', async () => {
            const end = new Date(Date.now() + 7200000).toISOString();
            const req = makeAuthRequest('POST', '/api/focus/blocks', token, {
                body: { label: 'Test', scheduledEnd: end },
            });
            const res = await POST(req);
            expect(res.status).toBe(400);
        });
    });

    describe('GET /api/focus/blocks', () => {
        it('FOCUS-003: list blocks → 200', async () => {
            const req = makeAuthRequest('GET', '/api/focus/blocks', token);
            const res = await GET(req);
            const body = await res.json();
            expect(res.status).toBe(200);
            expect(body.blocks).toBeDefined();
        });
    });

    describe('GET /api/focus/blocks/next', () => {
        it('FOCUS-004: get next block → 200', async () => {
            const req = makeAuthRequest('GET', '/api/focus/blocks/next', token);
            const res = await nextGET(req);
            expect(res.status).toBe(200);
        });
    });

    describe('PATCH /api/focus/blocks/[id]', () => {
        let blockId: string;

        beforeAll(async () => {
            const start = new Date(Date.now() + 3600000).toISOString();
            const end = new Date(Date.now() + 7200000).toISOString();
            const [block] = await db.insert(focusBlocks).values({
                userId,
                label: 'Test Block',
                scheduledStart: new Date(start),
                scheduledEnd: new Date(end),
                enabled: true,
            }).returning();
            blockId = block.id;
        });

        it('FOCUS-005: update block → 200', async () => {
            const req = makeAuthRequest('PATCH', `/api/focus/blocks/${blockId}`, token, {
                body: { label: 'Updated' },
            });
            const res = await PATCH(req, { params: Promise.resolve({ id: blockId }) });
            expect(res.status).toBe(200);
        });
    });

    describe('DELETE /api/focus/blocks/[id]', () => {
        it('FOCUS-006: delete block → 200', async () => {
            const start = new Date(Date.now() + 3600000).toISOString();
            const end = new Date(Date.now() + 7200000).toISOString();
            const [block] = await db.insert(focusBlocks).values({
                userId,
                label: 'To Delete',
                scheduledStart: new Date(start),
                scheduledEnd: new Date(end),
            }).returning();

            const req = makeAuthRequest('DELETE', `/api/focus/blocks/${block.id}`, token);
            const res = await DELETE(req, { params: Promise.resolve({ id: block.id }) });
            expect(res.status).toBe(200);
        });
    });
});
