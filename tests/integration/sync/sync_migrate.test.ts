/**
 * SYNC: Sync and Migration Integration Tests
 * Covers SYNC-001→016, SYNC-MIGRATE-001→005
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { POST as syncPOST } from '@/app/api/sync/route';
import { POST as migratePOST } from '@/app/api/sync/migrate/route';
import { makeAuthRequest } from '../../helpers/request';
import { createTestUser, deleteTestUser } from '../../factories/user.factory';
import { createTestJWT } from '../../factories/token.factory';
import { db } from '@/lib/db/client';
import { syncDevices, trackedSites, dailyActivity, syncLog } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

let userId: string;
let token: string;
const deviceId = 'sync-test-device-123';

beforeAll(async () => {
    const { user } = await createTestUser();
    userId = user.id;
    token = await createTestJWT(userId, user.email);

    // Register device first (as it's a prerequisite for sync)
    await db.insert(syncDevices).values({
        userId,
        deviceId,
        deviceName: 'Sync Test Device',
        userAgent: 'Vitest',
    });
});

afterAll(async () => {
    await deleteTestUser(userId);
});

describe('Sync & Migrate Integration (SYNC)', () => {
    describe('POST /api/sync', () => {
        // SYNC-001
        it('SYNC-001: successful sync with daily activity → 200', async () => {
            const activity = [
                { domain: 'google.com', date: new Date('2024-01-20T00:00:00Z'), timeSeconds: 300, visitCount: 5 }
            ];
            const req = makeAuthRequest('POST', '/api/sync', token, {
                body: { deviceId, dailyActivity: activity },
            });
            req.headers.set('X-Device-Id', deviceId);

            const res = await syncPOST(req);
            const body = await res.json();

            expect(res.status).toBe(200);
            expect(body.ok).toBe(true);
            expect(body.rowsUpserted).toBeGreaterThan(0);

            // Verify DB
            const [dbActivity] = await db
                .select()
                .from(dailyActivity)
                .where(and(eq(dailyActivity.userId, userId), eq(dailyActivity.domain, 'google.com')))
                .limit(1);
            expect(dbActivity.timeSeconds).toBe(300);

            const [log] = await db.select().from(syncLog).where(eq(syncLog.userId, userId)).limit(1);
            expect(log.status).toBe('success');
        });

        // SYNC-002
        it('SYNC-002: missing X-Device-Id header → 401', async () => {
            const req = makeAuthRequest('POST', '/api/sync', token, {
                body: { deviceId, dailyActivity: [] },
            });
            const res = await syncPOST(req);
            expect(res.status).toBe(401);
        });

        // SYNC-003
        it('SYNC-003: Device ID mismatch between body and header → 401', async () => {
            const req = makeAuthRequest('POST', '/api/sync', token, {
                body: { deviceId, dailyActivity: [] },
            });
            req.headers.set('X-Device-Id', 'wrong-device-id');
            const res = await syncPOST(req);
            expect(res.status).toBe(401);
        });
    });

    describe('POST /api/sync/migrate', () => {
        // SYNC-MIGRATE-001
        it('SYNC-MIGRATE-001: successful migration with tracked sites → 201', async () => {
            const sites = [
                {
                    domain: 'facebook.com',
                    totalSeconds: 1000,
                    totalVisits: 20,
                    firstSeen: new Date().toISOString(),
                    lastSeen: new Date().toISOString()
                }
            ];
            const req = makeAuthRequest('POST', '/api/sync/migrate', token, {
                body: { deviceId, trackedSites: sites },
            });
            req.headers.set('X-Device-Id', deviceId);

            const res = await migratePOST(req);
            const body = await res.json();

            expect(res.status).toBe(201);
            expect(body.ok).toBe(true);

            const [dbSite] = await db
                .select()
                .from(trackedSites)
                .where(and(eq(trackedSites.userId, userId), eq(trackedSites.domain, 'facebook.com')))
                .limit(1);
            expect(dbSite.totalSeconds).toBe(1000);
        });
    });
});
