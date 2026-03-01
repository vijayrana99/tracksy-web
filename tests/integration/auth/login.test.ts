/**
 * AUTH: Login Route Integration Tests
 * Covers AUTH-LOGIN-001 → AUTH-LOGIN-012
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { POST } from '@/app/api/auth/login/route';
import { makeRequest } from '../../helpers/request';
import { createTestUser, deleteTestUser } from '../../factories/user.factory';

let userId: string;
let userEmail: string;
const userPassword = 'Password123!';

beforeAll(async () => {
    const { user } = await createTestUser({ password: userPassword });
    userId = user.id;
    userEmail = user.email;
});

afterAll(async () => {
    await deleteTestUser(userId);
});

describe('POST /api/auth/login (AUTH-LOGIN)', () => {
    // AUTH-LOGIN-001
    it('AUTH-LOGIN-001: valid credentials → 200 with tokens', async () => {
        const req = makeRequest('POST', '/api/auth/login', {
            body: { email: userEmail, password: userPassword },
        });
        const res = await POST(req);
        const body = await res.json();
        expect(res.status).toBe(200);
        expect(body).toHaveProperty('accessToken');
        expect(body).toHaveProperty('refreshToken');
        expect(body.user.email).toBe(userEmail);
    });

    // AUTH-LOGIN-002
    it('AUTH-LOGIN-002: response includes user object with expected fields', async () => {
        const req = makeRequest('POST', '/api/auth/login', {
            body: { email: userEmail, password: userPassword },
        });
        const res = await POST(req);
        const body = await res.json();
        expect(body.user).toMatchObject({ email: userEmail });
        expect(body.user).toHaveProperty('id');
        expect(typeof body.user.emailVerified).toBe('boolean');
    });

    // AUTH-LOGIN-003
    it('AUTH-LOGIN-003: wrong password → 401', async () => {
        const req = makeRequest('POST', '/api/auth/login', {
            body: { email: userEmail, password: 'WrongPassword!' },
        });
        const res = await POST(req);
        expect(res.status).toBe(401);
        const body = await res.json();
        expect(body.error).toMatch(/invalid credentials/i);
    });

    // AUTH-LOGIN-004
    it('AUTH-LOGIN-004: non-existent email → 401', async () => {
        const req = makeRequest('POST', '/api/auth/login', {
            body: { email: 'nobody@example.com', password: userPassword },
        });
        const res = await POST(req);
        expect(res.status).toBe(401);
    });

    // AUTH-LOGIN-005
    it('AUTH-LOGIN-005: invalid email format → 400', async () => {
        const req = makeRequest('POST', '/api/auth/login', {
            body: { email: 'bademail', password: 'pass' },
        });
        const res = await POST(req);
        expect(res.status).toBe(400);
    });

    // AUTH-LOGIN-006
    it('AUTH-LOGIN-006: missing password → 400', async () => {
        const req = makeRequest('POST', '/api/auth/login', {
            body: { email: userEmail },
        });
        const res = await POST(req);
        expect(res.status).toBe(400);
    });

    // AUTH-LOGIN-007
    it('AUTH-LOGIN-007: empty body → 400', async () => {
        const req = makeRequest('POST', '/api/auth/login', { body: {} });
        const res = await POST(req);
        expect(res.status).toBe(400);
    });

    // AUTH-LOGIN-008
    it('AUTH-LOGIN-008: invalid JSON body → 400', async () => {
        const req = new Request('http://localhost:3000/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: 'not-json',
        });
        const res = await POST(req);
        expect(res.status).toBe(400);
    });

    // AUTH-LOGIN-009
    it('AUTH-LOGIN-009: sets httpOnly access_token cookie on success', async () => {
        const req = makeRequest('POST', '/api/auth/login', {
            body: { email: userEmail, password: userPassword },
        });
        const res = await POST(req);
        expect(res.status).toBe(200);
        const setCookie = res.headers.get('set-cookie');
        expect(setCookie).toContain('access_token=');
        expect(setCookie).toContain('HttpOnly');
    });

    // AUTH-LOGIN-010
    it('AUTH-LOGIN-010: email lookup is case-insensitive', async () => {
        const req = makeRequest('POST', '/api/auth/login', {
            body: { email: userEmail.toUpperCase(), password: userPassword },
        });
        const res = await POST(req);
        expect(res.status).toBe(200);
    });

    // AUTH-LOGIN-011 – Rate limit test (needs 11+ requests to trigger 429)
    it('AUTH-LOGIN-011: rate limiting returns 429 after threshold', async () => {
        const badIp = `127.99.99.${Date.now() % 255}`;
        let last: Response = null!;
        // The auth limit is 10 per minute. Send 11 from the same IP.
        for (let i = 0; i < 11; i++) {
            last = await POST(
                makeRequest('POST', '/api/auth/login', {
                    body: { email: 'spam@example.com', password: 'pw' },
                    headers: { 'x-forwarded-for': badIp },
                })
            );
        }
        expect(last.status).toBe(429);
        const body = await last.json();
        expect(body).toHaveProperty('error');
    });

    // AUTH-LOGIN-012
    it('AUTH-LOGIN-012: Retry-After header present on 429 response', async () => {
        const badIp2 = `127.88.88.${Date.now() % 254}`;
        let last: Response = null!;
        for (let i = 0; i < 11; i++) {
            last = await POST(
                makeRequest('POST', '/api/auth/login', {
                    body: { email: 'spam2@example.com', password: 'pw' },
                    headers: { 'x-forwarded-for': badIp2 },
                })
            );
        }
        expect(last.status).toBe(429);
        expect(last.headers.get('Retry-After')).not.toBeNull();
    });
});
