/**
 * SETTINGS: Settings Integration Tests
 * Covers SET-GET, SET-PREF, SET-POMO
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { GET } from '@/app/api/settings/route';
import { PUT as prefPUT } from '@/app/api/settings/preferences/route';
import { PUT as pomoPUT } from '@/app/api/settings/pomodoro/route';
import { makeAuthRequest } from '../../helpers/request';
import { createTestUser, deleteTestUser } from '../../factories/user.factory';
import { createTestJWT } from '../../factories/token.factory';
import { db } from '@/lib/db/client';
import { userPreferences, pomodoroSettings } from '@/lib/db/schema';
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
        // SET-GET
        it('SET-GET: fetching all settings → 200', async () => {
            const req = makeAuthRequest('GET', '/api/settings', token);
            const res = await GET(req);
            const body = await res.json();

            expect(res.status).toBe(200);
            expect(body).toHaveProperty('preferences');
            expect(body).toHaveProperty('pomodoro');
            expect(body).toHaveProperty('blockedDomains');
        });
    });

    describe('PUT /api/settings/preferences', () => {
        // SET-PREF
        it('SET-PREF: updating preferences → 200', async () => {
            const req = makeAuthRequest('PUT', '/api/settings/preferences', token, {
                body: { nightMode: true, inactivityIntervalS: 600 },
            });
            const res = await prefPUT(req);
            const body = await res.json();

            expect(res.status).toBe(200);
            expect(body.ok).toBe(true);

            const [pref] = await db.select().from(userPreferences).where(eq(userPreferences.userId, userId)).limit(1);
            expect(pref.nightMode).toBe(true);
            expect(pref.inactivityIntervalS).toBe(600);
        });
    });

    describe('PUT /api/settings/pomodoro', () => {
        // SET-POMO
        it('SET-POMO: updating pomodoro settings → 200', async () => {
            const req = makeAuthRequest('PUT', '/api/settings/pomodoro', token, {
                body: { isEnabled: true, workSeconds: 2000 },
            });
            const res = await pomoPUT(req);
            const body = await res.json();

            expect(res.status).toBe(200);
            expect(body.ok).toBe(true);

            const [pomo] = await db.select().from(pomodoroSettings).where(eq(pomodoroSettings.userId, userId)).limit(1);
            expect(pomo.isEnabled).toBe(true);
            expect(pomo.workSeconds).toBe(2000);
        });
    });
});
