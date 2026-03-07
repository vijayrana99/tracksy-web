/**
 * SETTINGS: Settings Integration Tests
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { GET } from '@/app/api/settings/route';
import { PUT as prefPUT } from '@/app/api/settings/preferences/route';
import { PUT as pomoPUT } from '@/app/api/settings/pomodoro/route';
import { PUT as blockedPUT } from '@/app/api/settings/blocked/route';
import { PUT as limitsPUT } from '@/app/api/settings/limits/route';
import { makeAuthRequest } from '../../helpers/request';
import { createTestUser, deleteTestUser } from '../../factories/user.factory';
import { createTestJWT } from '../../factories/token.factory';
import { db } from '@/lib/db/client';
import { userPreferences, pomodoroSettings, blockedDomains, timeRestrictions } from '@/lib/db/schema';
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

describe('Settings Integration (SET)', () => {
    describe('GET /api/settings', () => {
        it('SET-001: fetch settings → 200', async () => {
            const req = makeAuthRequest('GET', '/api/settings', token);
            const res = await GET(req);
            const body = await res.json();
            expect(res.status).toBe(200);
            expect(body).toHaveProperty('preferences');
        });
    });

    describe('PUT /api/settings/preferences', () => {
        it('SET-002: update preferences → 200', async () => {
            const req = makeAuthRequest('PUT', '/api/settings/preferences', token, {
                body: { nightMode: true, inactivityIntervalS: 600 },
            });
            const res = await prefPUT(req);
            expect(res.status).toBe(200);
        });
    });

    describe('PUT /api/settings/pomodoro', () => {
        it('SET-003: update pomodoro → 200', async () => {
            const req = makeAuthRequest('PUT', '/api/settings/pomodoro', token, {
                body: { isEnabled: true, workSeconds: 2000 },
            });
            const res = await pomoPUT(req);
            expect(res.status).toBe(200);
        });
    });

    describe('PUT /api/settings/blocked', () => {
        it('SET-004: add blocked domains → 200', async () => {
            const req = makeAuthRequest('PUT', '/api/settings/blocked', token, {
                body: { domains: ['facebook.com', 'reddit.com'] },
            });
            const res = await blockedPUT(req);
            const body = await res.json();
            expect(res.status).toBe(200);
            expect(body.count).toBe(2);
        });

        it('SET-005: empty clears → 200', async () => {
            const req = makeAuthRequest('PUT', '/api/settings/blocked', token, {
                body: { domains: [] },
            });
            const res = await blockedPUT(req);
            expect(res.status).toBe(200);
        });
    });

    describe('PUT /api/settings/limits', () => {
        it('SET-006: add time restrictions → 200', async () => {
            const req = makeAuthRequest('PUT', '/api/settings/limits', token, {
                body: { restrictions: [{ domain: 'youtube.com', limitSeconds: 3600 }] },
            });
            const res = await limitsPUT(req);
            expect(res.status).toBe(200);
        });

        it('SET-007: empty clears → 200', async () => {
            const req = makeAuthRequest('PUT', '/api/settings/limits', token, {
                body: { restrictions: [] },
            });
            const res = await limitsPUT(req);
            expect(res.status).toBe(200);
        });
    });
});
