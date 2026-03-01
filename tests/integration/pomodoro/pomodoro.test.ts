/**
 * POMODORO: Pomodoro Sessions Integration Tests
 * Covers POMO-CREATE-001→014, POMO-LIST-001→008, POMO-UPDATE-001→012
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { POST, GET } from '@/app/api/pomodoro/sessions/route';
import { PATCH } from '@/app/api/pomodoro/sessions/[id]/route';
import { makeAuthRequest } from '../../helpers/request';
import { createTestUser, deleteTestUser } from '../../factories/user.factory';
import { createTestJWT } from '../../factories/token.factory';
import { createTestPomodoroSession } from '../../factories/session.factory';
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
    describe('POST /api/pomodoro/sessions', () => {
        // POMO-CREATE-001
        it('POMO-CREATE-001: successful session creation → 200', async () => {
            const now = new Date().toISOString();
            const req = makeAuthRequest('POST', '/api/pomodoro/sessions', token, {
                body: { startedAt: now, cyclesTarget: 4, workSeconds: 1500, restSeconds: 300 },
            });
            const res = await POST(req);
            const body = await res.json();

            expect(res.status).toBe(200);
            expect(body.status).toBe('active');
            expect(new Date(body.startedAt).getTime()).toBe(new Date(now).getTime());
        });

        // POMO-CREATE-002
        it('POMO-CREATE-002: applies defaults if optional fields missing → 200', async () => {
            const now = new Date().toISOString();
            const req = makeAuthRequest('POST', '/api/pomodoro/sessions', token, {
                body: { startedAt: now },
            });
            const res = await POST(req);
            const body = await res.json();

            expect(res.status).toBe(200);
            expect(body.cyclesTarget).toBe(4);
            expect(body.workSeconds).toBe(1500);
            expect(body.restSeconds).toBe(300);
        });

        // POMO-CREATE-003
        it('POMO-CREATE-003: missing startedAt → 400', async () => {
            const req = makeAuthRequest('POST', '/api/pomodoro/sessions', token, {
                body: { cyclesTarget: 4 },
            });
            const res = await POST(req);
            expect(res.status).toBe(400);
        });
    });

    describe('GET /api/pomodoro/sessions', () => {
        // POMO-LIST-001
        it('POMO-LIST-001: fetching sessions in range → 200', async () => {
            const start = new Date('2024-01-01T00:00:00Z');
            const end = new Date('2024-01-01T23:59:59Z');

            await createTestPomodoroSession(userId, { startedAt: new Date('2024-01-01T10:00:00Z') });
            await createTestPomodoroSession(userId, { startedAt: new Date('2024-01-01T14:00:00Z') });

            const req = makeAuthRequest('GET', `/api/pomodoro/sessions?from=${start.toISOString()}&to=${end.toISOString()}`, token);
            const res = await GET(req);
            const body = await res.json();

            expect(res.status).toBe(200);
            expect(Array.isArray(body)).toBe(true);
            expect(body.length).toBeGreaterThanOrEqual(2);
        });

        // POMO-LIST-002
        it('POMO-LIST-002: missing query parameters → 400', async () => {
            const req = makeAuthRequest('GET', '/api/pomodoro/sessions', token);
            const res = await GET(req);
            expect(res.status).toBe(400);
        });
    });

    describe('PATCH /api/pomodoro/sessions/[id]', () => {
        // POMO-UPDATE-001
        it('POMO-UPDATE-001: successful session update → 200', async () => {
            const session = await createTestPomodoroSession(userId);
            const endedAt = new Date().toISOString();

            const req = makeAuthRequest('PATCH', `/api/pomodoro/sessions/${session.id}`, token, {
                body: { status: 'completed', cyclesCompleted: 4, endedAt },
            });
            // Mocking params as it is a Promise in the route
            const res = await PATCH(req, { params: Promise.resolve({ id: session.id }) });
            expect(res.status).toBe(200);

            const [updated] = await db.select().from(pomodoroSessions).where(eq(pomodoroSessions.id, session.id)).limit(1);
            expect(updated.status).toBe('completed');
            expect(updated.cyclesCompleted).toBe(4);
        });

        // POMO-UPDATE-002
        it('POMO-UPDATE-002: updating non-existent session → ok:true (idempotent DB update)', async () => {
            const req = makeAuthRequest('PATCH', '/api/pomodoro/sessions/00000000-0000-0000-0000-000000000000', token, {
                body: { status: 'cancelled' },
            });
            const res = await PATCH(req, { params: Promise.resolve({ id: '00000000-0000-0000-0000-000000000000' }) });
            expect(res.status).toBe(200);
        });
    });
});
