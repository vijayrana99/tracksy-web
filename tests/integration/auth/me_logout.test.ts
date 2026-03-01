/**
 * AUTH: /me and /logout Route Integration Tests
 * Covers AUTH-ME-001→007, AUTH-LOGOUT-001→007
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { GET } from '@/app/api/auth/me/route';
import { POST as logoutPOST } from '@/app/api/auth/logout/route';
import { makeRequest, makeAuthRequest } from '../../helpers/request';
import { createTestUser, deleteTestUser } from '../../factories/user.factory';
import { createTestJWT } from '../../factories/token.factory';
import { signRefreshToken, hashToken } from '@/lib/auth/jwt';
import { db } from '@/lib/db/client';
import { refreshTokens } from '@/lib/db/schema';

let userId: string;
let userEmail: string;
let token: string;

beforeAll(async () => {
    const { user } = await createTestUser();
    userId = user.id;
    userEmail = user.email;
    token = await createTestJWT(userId, userEmail);
});

afterAll(async () => {
    await deleteTestUser(userId);
});

describe('GET /api/auth/me (AUTH-ME)', () => {
    // AUTH-ME-001
    it('AUTH-ME-001: valid token returns user profile', async () => {
        const req = makeAuthRequest('GET', '/api/auth/me', token);
        const res = await GET(req);
        const body = await res.json();
        expect(res.status).toBe(200);
        expect(body.id).toBe(userId);
        expect(body.email).toBe(userEmail);
    });

    // AUTH-ME-002
    it('AUTH-ME-002: response includes expected fields', async () => {
        const req = makeAuthRequest('GET', '/api/auth/me', token);
        const res = await GET(req);
        const body = await res.json();
        expect(body).toHaveProperty('id');
        expect(body).toHaveProperty('email');
        expect(body).toHaveProperty('fullName');
        expect(body).toHaveProperty('createdAt');
        expect(typeof body.emailVerified).toBe('boolean');
    });

    // AUTH-ME-003
    it('AUTH-ME-003: no auth token → 401', async () => {
        const req = makeRequest('GET', '/api/auth/me');
        const res = await GET(req);
        expect(res.status).toBe(401);
    });

    // AUTH-ME-004
    it('AUTH-ME-004: expired token → 401', async () => {
        const { createExpiredJWT } = await import('../../factories/token.factory');
        const expiredToken = await createExpiredJWT(userId, userEmail);
        const req = makeAuthRequest('GET', '/api/auth/me', expiredToken);
        const res = await GET(req);
        expect(res.status).toBe(401);
    });

    // AUTH-ME-005
    it('AUTH-ME-005: malformed token → 401', async () => {
        const req = makeAuthRequest('GET', '/api/auth/me', 'not.a.valid.token');
        const res = await GET(req);
        expect(res.status).toBe(401);
    });

    // AUTH-ME-006
    it('AUTH-ME-006: token for non-existent user → 404', async () => {
        const ghostToken = await createTestJWT('00000000-0000-0000-0000-000000000000', 'ghost@example.com');
        const req = makeAuthRequest('GET', '/api/auth/me', ghostToken);
        const res = await GET(req);
        expect(res.status).toBe(404);
    });

    // AUTH-ME-007
    it('AUTH-ME-007: Bearer token via Authorization header works', async () => {
        const req = makeAuthRequest('GET', '/api/auth/me', token);
        const res = await GET(req);
        expect(res.status).toBe(200);
    });
});

describe('POST /api/auth/logout (AUTH-LOGOUT)', () => {
    async function createRefreshToken() {
        const rt = signRefreshToken();
        const rtHash = hashToken(rt);
        const expires = new Date(Date.now() + 90 * 24 * 3600 * 1000);
        await db.insert(refreshTokens).values({
            userId,
            tokenHash: rtHash,
            expiresAt: expires,
        });
        return rt;
    }

    // AUTH-LOGOUT-001
    it('AUTH-LOGOUT-001: valid logout → 200 with ok:true', async () => {
        const rt = await createRefreshToken();
        const req = makeAuthRequest('POST', '/api/auth/logout', token, {
            body: { refreshToken: rt },
        });
        const res = await logoutPOST(req);
        const body = await res.json();
        expect(res.status).toBe(200);
        expect(body.ok).toBe(true);
    });

    // AUTH-LOGOUT-002
    it('AUTH-LOGOUT-002: response clears access_token cookie', async () => {
        const rt = await createRefreshToken();
        const req = makeAuthRequest('POST', '/api/auth/logout', token, {
            body: { refreshToken: rt },
        });
        const res = await logoutPOST(req);
        expect(res.status).toBe(200);
        const setCookie = res.headers.get('set-cookie') ?? '';
        expect(setCookie).toContain('access_token=');
        expect(setCookie).toContain('Max-Age=0');
    });

    // AUTH-LOGOUT-003
    it('AUTH-LOGOUT-003: no auth token → 401', async () => {
        const rt = await createRefreshToken();
        const req = makeRequest('POST', '/api/auth/logout', { body: { refreshToken: rt } });
        const res = await logoutPOST(req);
        expect(res.status).toBe(401);
    });

    // AUTH-LOGOUT-004
    it('AUTH-LOGOUT-004: missing refreshToken in body → 400', async () => {
        const req = makeAuthRequest('POST', '/api/auth/logout', token, { body: {} });
        const res = await logoutPOST(req);
        expect(res.status).toBe(400);
    });

    // AUTH-LOGOUT-005
    it('AUTH-LOGOUT-005: non-existent refreshToken still returns 200 (idempotent)', async () => {
        const req = makeAuthRequest('POST', '/api/auth/logout', token, {
            body: { refreshToken: 'nonexistent-token-xyz-123' },
        });
        const res = await logoutPOST(req);
        expect(res.status).toBe(200);
    });
});
