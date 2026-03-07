/**
 * SYNC: Sync and Migration Integration Tests
 * Covers core sync functionality
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { POST as syncPOST } from '@/app/api/sync/route';
import { POST as migratePOST } from '@/app/api/sync/migrate/route';
import { makeAuthRequest } from '../../helpers/request';
import { createTestUser, deleteTestUser } from '../../factories/user.factory';
import { createTestJWT } from '../../factories/token.factory';
import { db } from '@/lib/db/client';
import { syncDevices, trackedSites, dailyActivity, syncLog, activityIntervals } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

let userId: string;
let token: string;
const deviceId = 'sync-test-device-123';

beforeAll(async () => {
    const { user } = await createTestUser();
    userId = user.id;
    token = await createTestJWT(userId, user.email);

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
        });

        it('SYNC-002: missing X-Device-Id header → 401', async () => {
            const req = makeAuthRequest('POST', '/api/sync', token, {
                body: { deviceId, dailyActivity: [] },
            });
            const res = await syncPOST(req);
            expect(res.status).toBe(401);
        });

        it('SYNC-003: Device ID mismatch → 401', async () => {
            const req = makeAuthRequest('POST', '/api/sync', token, {
                body: { deviceId, dailyActivity: [] },
            });
            req.headers.set('X-Device-Id', 'wrong-device-id');
            const res = await syncPOST(req);
            expect(res.status).toBe(401);
        });

        it('SYNC-004: sync with intervals → 200', async () => {
            const intervalsData = [
                {
                    domain: 'github.com',
                    date: new Date('2024-01-20T00:00:00Z'),
                    startedAt: new Date('2024-01-20T10:00:00Z'),
                    endedAt: new Date('2024-01-20T10:30:00Z')
                }
            ];
            const req = makeAuthRequest('POST', '/api/sync', token, {
                body: { deviceId, intervals: intervalsData },
            });
            req.headers.set('X-Device-Id', deviceId);

            const res = await syncPOST(req);
            expect(res.status).toBe(200);
        });

        it('SYNC-005: sync with settings → 200', async () => {
            const settings = {
                preferences: { nightMode: true, inactivityIntervalS: 60 }
            };
            const req = makeAuthRequest('POST', '/api/sync', token, {
                body: { deviceId, settings },
            });
            req.headers.set('X-Device-Id', deviceId);

            const res = await syncPOST(req);
            expect(res.status).toBe(200);
        });

        it('SYNC-006: empty arrays → 200', async () => {
            const req = makeAuthRequest('POST', '/api/sync', token, {
                body: { deviceId, dailyActivity: [], intervals: [], pageVisits: [] },
            });
            req.headers.set('X-Device-Id', deviceId);

            const res = await syncPOST(req);
            expect(res.status).toBe(200);
        });

        it('SYNC-007: multiple data types → 200', async () => {
            const req = makeAuthRequest('POST', '/api/sync', token, {
                body: {
                    deviceId,
                    dailyActivity: [{ domain: 'multi.com', date: new Date('2024-01-23T00:00:00Z'), timeSeconds: 200, visitCount: 4 }],
                    intervals: [{ domain: 'multi.com', date: new Date('2024-01-23T00:00:00Z'), startedAt: new Date('2024-01-23T09:00:00Z'), endedAt: new Date('2024-01-23T09:30:00Z') }],
                    settings: { preferences: { nightMode: false } }
                },
            });
            req.headers.set('X-Device-Id', deviceId);

            const res = await syncPOST(req);
            expect(res.status).toBe(200);
        });

        it('SYNC-008: response includes serverTime → 200', async () => {
            const req = makeAuthRequest('POST', '/api/sync', token, {
                body: { deviceId, dailyActivity: [] },
            });
            req.headers.set('X-Device-Id', deviceId);

            const res = await syncPOST(req);
            const body = await res.json();
            expect(res.status).toBe(200);
            expect(body.serverTime).toBeDefined();
        });
    });

    describe('POST /api/sync/migrate', () => {
        it('SYNC-MIGRATE-001: successful migration → 201', async () => {
            const sites = [
                { domain: 'facebook.com', totalSeconds: 1000, totalVisits: 20, firstSeen: new Date().toISOString(), lastSeen: new Date().toISOString() }
            ];
            const req = makeAuthRequest('POST', '/api/sync/migrate', token, {
                body: { deviceId, trackedSites: sites },
            });
            req.headers.set('X-Device-Id', deviceId);

            const res = await migratePOST(req);
            expect(res.status).toBe(201);
        });

        it('SYNC-MIGRATE-002: missing X-Device-Id → 401', async () => {
            const req = makeAuthRequest('POST', '/api/sync/migrate', token, {
                body: { deviceId, trackedSites: [] },
            });
            const res = await migratePOST(req);
            expect(res.status).toBe(401);
        });

        it('SYNC-MIGRATE-003: empty trackedSites → 201', async () => {
            const req = makeAuthRequest('POST', '/api/sync/migrate', token, {
                body: { deviceId, trackedSites: [] },
            });
            req.headers.set('X-Device-Id', deviceId);

            const res = await migratePOST(req);
            expect(res.status).toBe(201);
        });
    });
});
