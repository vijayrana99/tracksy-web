/**
 * STATS: Statistics Integration Tests
 * Covers STATS-SUM, STATS-SITES, STATS-DOMAIN, STATS-HEAT
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { GET as summaryGET } from '@/app/api/stats/summary/route';
import { GET as sitesGET } from '@/app/api/stats/sites/route';
import { GET as domainGET } from '@/app/api/stats/domain/[domain]/route';
import { GET as heatmapGET } from '@/app/api/stats/heatmap/route';
import { makeAuthRequest } from '../../helpers/request';
import { createTestUser, deleteTestUser } from '../../factories/user.factory';
import { createTestJWT } from '../../factories/token.factory';
import { db } from '@/lib/db/client';
import { dailyActivity, trackedSites, hourlyActivity } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

let userId: string;
let token: string;
const domain = 'test-stats.com';
const date = new Date('2024-01-01T00:00:00Z');

beforeAll(async () => {
    const { user } = await createTestUser();
    userId = user.id;
    token = await createTestJWT(userId, user.email);

    // Seed data
    await db.insert(trackedSites).values({
        userId,
        domain,
        totalSeconds: 3600,
        totalVisits: 10,
        firstSeen: date,
        lastSeen: date,
    });

    await db.insert(dailyActivity).values({
        userId,
        domain,
        date,
        timeSeconds: 3600,
        visitCount: 10,
    });

    await db.insert(hourlyActivity).values({
        userId,
        domain,
        date,
        hour: 10,
        timeSeconds: 1800,
        sessionCount: 5,
    });
});

afterAll(async () => {
    await deleteTestUser(userId);
});

describe('Stats Integration (STATS)', () => {
    describe('GET /api/stats/summary', () => {
        // STATS-SUM-001
        it('STATS-SUM-001: fetching summary → 200', async () => {
            const from = '2024-01-01';
            const to = '2024-01-02';
            const req = makeAuthRequest('GET', `/api/stats/summary?from=${from}&to=${to}`, token);
            const res = await summaryGET(req);
            const body = await res.json();

            expect(res.status).toBe(200);
            expect(body.totalSeconds).toBe(3600);
            expect(body.uniqueSites).toBe(1);
        });

        // STATS-SUM-002
        it('STATS-SUM-002: missing query params → 400', async () => {
            const req = makeAuthRequest('GET', '/api/stats/summary', token);
            const res = await summaryGET(req);
            expect(res.status).toBe(400);
        });
    });

    describe('GET /api/stats/sites', () => {
        // STATS-SITES-001
        it('STATS-SITES-001: fetching sites list → 200', async () => {
            const req = makeAuthRequest('GET', '/api/stats/sites', token);
            const res = await sitesGET(req);
            const body = await res.json();

            expect(res.status).toBe(200);
            expect(body.sites.length).toBeGreaterThanOrEqual(1);
            expect(body.sites[0].domain).toBe(domain);
        });
    });

    describe('GET /api/stats/domain/[domain]', () => {
        // STATS-DOMAIN-001
        it('STATS-DOMAIN-001: fetching specific domain stats → 200', async () => {
            const req = makeAuthRequest('GET', `/api/stats/domain/${domain}`, token);
            const res = await domainGET(req, { params: Promise.resolve({ domain }) });
            const body = await res.json();

            expect(res.status).toBe(200);
            expect(body.domain).toBe(domain);
            expect(body.lifetime.totalSeconds).toBe(3600);
        });

        // STATS-DOMAIN-002
        it('STATS-DOMAIN-002: non-existent domain → 404', async () => {
            const req = makeAuthRequest('GET', '/api/stats/domain/notfound.com', token);
            const res = await domainGET(req, { params: Promise.resolve({ domain: 'notfound.com' }) });
            expect(res.status).toBe(404);
        });
    });

    describe('GET /api/stats/heatmap', () => {
        // STATS-HEAT-001
        it('STATS-HEAT-001: fetching heatmap data → 200', async () => {
            const from = '2024-01-01';
            const to = '2024-01-02';
            const req = makeAuthRequest('GET', `/api/stats/heatmap?from=${from}&to=${to}`, token);
            const res = await heatmapGET(req);
            const body = await res.json();

            expect(res.status).toBe(200);
            expect(body.rows.length).toBeGreaterThanOrEqual(1);
            expect(body.rows[0].hour).toBe(10);
        });
    });
});
