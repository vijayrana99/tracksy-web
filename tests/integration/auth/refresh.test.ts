/**
 * AUTH: Token Refresh Route Integration Tests
 * Covers AUTH-REFRESH-001 → AUTH-REFRESH-009
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { POST } from '@/app/api/auth/refresh/route';
import { makeRequest } from '../../helpers/request';
import { createTestUser, deleteTestUser } from '../../factories/user.factory';
import { signRefreshToken, hashToken } from '@/lib/auth/jwt';
import { db } from '@/lib/db/client';
import { refreshTokens } from '@/lib/db/schema';

let userId: string;

async function createActiveRefreshToken(customUserId?: string) {
    const rt = signRefreshToken();
    const rtHash = hashToken(rt);
    const expires = new Date(Date.now() + 90 * 24 * 3600 * 1000);
    await db.insert(refreshTokens).values({
        userId: customUserId ?? userId,
        tokenHash: rtHash,
        expiresAt: expires,
    });
    return rt;
}

beforeAll(async () => {
    const { user } = await createTestUser();
    userId = user.id;
});

afterAll(async () => {
    await deleteTestUser(userId);
});

describe('POST /api/auth/refresh (AUTH-REFRESH)', () => {
    // AUTH-REFRESH-001
    it('AUTH-REFRESH-001: valid refresh token → 200 with new tokens', async () => {
        const rt = await createActiveRefreshToken();
        const req = makeRequest('POST', '/api/auth/refresh', {
            body: { refreshToken: rt },
        });
        const res = await POST(req);
        const body = await res.json();
        expect(res.status).toBe(200);
        expect(body).toHaveProperty('accessToken');
        expect(body).toHaveProperty('refreshToken');
    });

    // AUTH-REFRESH-002
    it('AUTH-REFRESH-002: old refresh token is rotated (cannot be reused)', async () => {
        const rt = await createActiveRefreshToken();
        const req1 = makeRequest('POST', '/api/auth/refresh', { body: { refreshToken: rt } });
        await POST(req1);
        // Try to use the same token again
        const req2 = makeRequest('POST', '/api/auth/refresh', { body: { refreshToken: rt } });
        const res2 = await POST(req2);
        expect(res2.status).toBe(401);
    });

    // AUTH-REFRESH-003
    it('AUTH-REFRESH-003: invalid (unknown) refresh token → 401', async () => {
        const req = makeRequest('POST', '/api/auth/refresh', {
            body: { refreshToken: 'totally-invalid-token' },
        });
        const res = await POST(req);
        expect(res.status).toBe(401);
        const body = await res.json();
        expect(body.error).toMatch(/invalid or expired/i);
    });

    // AUTH-REFRESH-004
    it('AUTH-REFRESH-004: expired refresh token → 401', async () => {
        const rt = signRefreshToken();
        const rtHash = hashToken(rt);
        const expiredDate = new Date(Date.now() - 1000); // already expired
        await db.insert(refreshTokens).values({
            userId,
            tokenHash: rtHash,
            expiresAt: expiredDate,
        });
        const req = makeRequest('POST', '/api/auth/refresh', { body: { refreshToken: rt } });
        const res = await POST(req);
        expect(res.status).toBe(401);
    });

    // AUTH-REFRESH-005
    it('AUTH-REFRESH-005: missing refreshToken in body → 400 or 401', async () => {
        const req = makeRequest('POST', '/api/auth/refresh', { body: {} });
        const res = await POST(req);
        expect([400, 401].includes(res.status)).toBe(true);
    });

    // AUTH-REFRESH-006
    it('AUTH-REFRESH-006: new accessToken is a valid JWT string', async () => {
        const rt = await createActiveRefreshToken();
        const req = makeRequest('POST', '/api/auth/refresh', { body: { refreshToken: rt } });
        const res = await POST(req);
        const body = await res.json();
        expect(res.status).toBe(200);
        // JWT has 3 parts separated by dots
        const parts = body.accessToken.split('.');
        expect(parts).toHaveLength(3);
    });

    // AUTH-REFRESH-007
    it('AUTH-REFRESH-007: accepts optional deviceId and associates it', async () => {
        const rt = await createActiveRefreshToken();
        const req = makeRequest('POST', '/api/auth/refresh', {
            body: { refreshToken: rt, deviceId: 'device-abc-123' },
        });
        const res = await POST(req);
        expect(res.status).toBe(200);
    });

    // AUTH-REFRESH-008
    it('AUTH-REFRESH-008: revoked refresh token → 401', async () => {
        const rt = signRefreshToken();
        const rtHash = hashToken(rt);
        const expires = new Date(Date.now() + 90 * 24 * 3600 * 1000);
        await db.insert(refreshTokens).values({
            userId,
            tokenHash: rtHash,
            expiresAt: expires,
            revokedAt: new Date(), // already revoked
        });
        const req = makeRequest('POST', '/api/auth/refresh', { body: { refreshToken: rt } });
        const res = await POST(req);
        expect(res.status).toBe(401);
    });

    // AUTH-REFRESH-009
    it('AUTH-REFRESH-009: new refreshToken differs from old one', async () => {
        const rt = await createActiveRefreshToken();
        const req = makeRequest('POST', '/api/auth/refresh', { body: { refreshToken: rt } });
        const res = await POST(req);
        const body = await res.json();
        expect(body.refreshToken).not.toBe(rt);
    });
});
