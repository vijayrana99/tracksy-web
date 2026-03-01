/**
 * STATS: Devices and Data Management Integration Tests
 * Covers STATS-DEVICES, STATS-DATA-DEL
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { GET as devicesGET } from '@/app/api/stats/devices/route';
import { DELETE as dataDELETE } from '@/app/api/stats/data/route';
import { makeAuthRequest } from '../../helpers/request';
import { createTestUser, deleteTestUser } from '../../factories/user.factory';
import { createTestJWT } from '../../factories/token.factory';
import { db } from '@/lib/db/client';
import { syncDevices, trackedSites, dailyActivity } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

let userId: string;
let token: string;

beforeAll(async () => {
    const { user } = await createTestUser();
    userId = user.id;
    token = await createTestJWT(userId, user.email);

    // Seed device
    await db.insert(syncDevices).values({
        userId,
        deviceId: 'test-device-id',
        deviceName: 'Test Laptop',
        userAgent: 'Mozilla/5.0',
    });

    // Seed data to delete
    await db.insert(trackedSites).values({
        userId,
        domain: 'to-be-deleted.com',
        totalSeconds: 100,
        totalVisits: 1,
        firstSeen: new Date(),
        lastSeen: new Date(),
    });
});

afterAll(async () => {
    await deleteTestUser(userId);
});

describe('Stats Device & Data Integration (STATS-MGMT)', () => {
    describe('GET /api/stats/devices', () => {
        // STATS-DEVICES
        it('STATS-DEVICES: fetching sync devices → 200', async () => {
            const req = makeAuthRequest('GET', '/api/stats/devices', token);
            const res = await devicesGET(req);
            const body = await res.json();

            expect(res.status).toBe(200);
            expect(body.devices.length).toBeGreaterThanOrEqual(1);
            expect(body.devices[0].deviceName).toBe('Test Laptop');
        });
    });

    describe('DELETE /api/stats/data', () => {
        // STATS-DATA-DEL
        it('STATS-DATA-DEL: clearing all tracking data → 200', async () => {
            const req = makeAuthRequest('DELETE', '/api/stats/data', token);
            const res = await dataDELETE(req);
            const body = await res.json();

            expect(res.status).toBe(200);
            expect(body.ok).toBe(true);

            const sites = await db.select().from(trackedSites).where(eq(trackedSites.userId, userId));
            expect(sites).toHaveLength(0);

            const activity = await db.select().from(dailyActivity).where(eq(dailyActivity.userId, userId));
            expect(activity).toHaveLength(0);
        });
    });
});
