/**
 * POMODORO: Pomodoro Sessions Tests
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { POST, GET } from '@/app/api/pomodoro/sessions/route';
import { PATCH } from '@/app/api/pomodoro/sessions/[id]/route';
import { makeAuthRequest } from '../../helpers/request';
import { createTestUser, deleteTestUser } from '../../factories/user.factory';
import { createTestJWT } from '../../factories/token.factory';
import { db } from '@/lib/db/client';
import { pomodoroSessions } from '@/lib/db/schema';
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

describe('Pomodoro Sessions (POMO)', () => {
    describe('POST', () => {
        it('POMO-001: create session → 200', async () => {
            const req = makeAuthRequest('POST', '/api/pomodoro/sessions', token, {
                body: { startedAt: new Date().toISOString(), cyclesTarget: 4, workSeconds: 1500, restSeconds: 300 },
            });
            const res = await POST(req);
            const body = await res.json();
            expect(res.status).toBe(200);
            expect(body.status).toBe('active');
        });

        it('POMO-002: defaults applied → 200', async () => {
            const req = makeAuthRequest('POST', '/api/pomodoro/sessions', token, {
                body: { startedAt: new Date().toISOString() },
            });
            const res = await POST(req);
            const body = await res.json();
            expect(res.status).toBe(200);
            expect(body.cyclesTarget).toBe(4);
        });

        it('POMO-003: missing startedAt → 400', async () => {
            const req = makeAuthRequest('POST', '/api/pomodoro/sessions', token, { body: {} });
            const res = await POST(req);
            expect(res.status).toBe(400);
        });
    });

    describe('GET', () => {
        it('POMO-004: list sessions → 200', async () => {
            const start = new Date('2024-01-01T00:00:00Z').toISOString();
            const end = new Date('2024-01-02T00:00:00Z').toISOString();
            const req = makeAuthRequest('GET', `/api/pomodoro/sessions?from=${start}&to=${end}`, token);
            const res = await GET(req);
            expect(res.status).toBe(200);
        });

        it('POMO-005: missing params → 400', async () => {
            const req = makeAuthRequest('GET', '/api/pomodoro/sessions', token);
            const res = await GET(req);
            expect(res.status).toBe(400);
        });
    });

    describe('PATCH', () => {
        let sessionId: string;

        beforeAll(async () => {
            const [session] = await db.insert(pomodoroSessions).values({
                userId,
                startedAt: new Date(),
                cyclesTarget: 4,
                workSeconds: 1500,
                restSeconds: 300,
                status: 'active',
            }).returning();
            sessionId = session.id;
        });

        it('POMO-006: update session → 200', async () => {
            const req = makeAuthRequest('PATCH', `/api/pomodoro/sessions/${sessionId}`, token, {
                body: { status: 'completed', cyclesCompleted: 3 },
            });
            const res = await PATCH(req, { params: Promise.resolve({ id: sessionId }) });
            expect(res.status).toBe(200);
        });
    });
});
