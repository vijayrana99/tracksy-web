/**
 * STATS: Advanced Statistics Integration Tests
 * Covers STATS-COMP, STATS-EXP
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { GET as compareGET } from '@/app/api/stats/compare/route';
import { GET as exportGET } from '@/app/api/stats/export/route';
import { makeAuthRequest } from '../../helpers/request';
import { createTestUser, deleteTestUser } from '../../factories/user.factory';
import { createTestJWT } from '../../factories/token.factory';
import { db } from '@/lib/db/client';
import { dailyActivity } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

let userId: string;
let token: string;
const domain = 'test-advanced-stats.com';

beforeAll(async () => {
    const { user } = await createTestUser();
    userId = user.id;
    token = await createTestJWT(userId, user.email);

    // Seed current data
    await db.insert(dailyActivity).values({
        userId,
        domain,
        date: new Date('2024-01-10T00:00:00Z'),
        timeSeconds: 3600,
        visitCount: 10,
    });

    // Seed previous data
    await db.insert(dailyActivity).values({
        userId,
        domain,
        date: new Date('2024-01-03T00:00:00Z'),
        timeSeconds: 1800,
        visitCount: 5,
    });
});

afterAll(async () => {
    await deleteTestUser(userId);
});

describe('Advanced Stats Integration (STATS-ADV)', () => {
    describe('GET /api/stats/compare', () => {
        // STATS-COMP-001
        it('STATS-COMP-001: fetching comparison stats → 200', async () => {
            const from = '2024-01-08';
            const to = '2024-01-14';
            const prevFrom = '2024-01-01';
            const prevTo = '2024-01-07';
            const req = makeAuthRequest('GET', `/api/stats/compare?from=${from}&to=${to}&prevFrom=${prevFrom}&prevTo=${prevTo}`, token);
            const res = await compareGET(req);
            const body = await res.json();

            expect(res.status).toBe(200);
            expect(body.current.totalSeconds).toBe(3600);
            expect(body.previous.totalSeconds).toBe(1800);
            expect(body.delta.totalSecondsPercent).toBe(100);
        });

        // STATS-COMP-002
        it('STATS-COMP-002: missing params → 400', async () => {
            const req = makeAuthRequest('GET', '/api/stats/compare', token);
            const res = await compareGET(req);
            expect(res.status).toBe(400);
        });
    });

    describe('GET /api/stats/export', () => {
        // STATS-EXP-001
        it('STATS-EXP-001: export as JSON → 200', async () => {
            const from = '2024-01-01';
            const to = '2024-01-31';
            const req = makeAuthRequest('GET', `/api/stats/export?from=${from}&to=${to}&format=json`, token);
            const res = await exportGET(req);
            const body = await res.json();

            expect(res.status).toBe(200);
            expect(Array.isArray(body)).toBe(true);
            expect(body.length).toBeGreaterThanOrEqual(2);
        });

        // STATS-EXP-002
        it('STATS-EXP-002: export as CSV → 200', async () => {
            const from = '2024-01-01';
            const to = '2024-01-31';
            const req = makeAuthRequest('GET', `/api/stats/export?from=${from}&to=${to}&format=csv`, token);
            const res = await exportGET(req);
            const text = await res.text();

            expect(res.status).toBe(200);
            expect(res.headers.get('Content-Type')).toBe('text/csv');
            expect(text).toContain('domain,date,timeSeconds,visitCount');
            expect(text).toContain(domain);
        });
    });
});
