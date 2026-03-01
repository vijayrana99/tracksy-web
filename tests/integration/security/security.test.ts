/**
 * SECURITY: Security Integration Tests
 * Covers SEC-AUTH, SEC-SQL, SEC-RATE
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { POST as loginPOST } from '@/app/api/auth/login/route';
import { GET as meGET } from '@/app/api/auth/me/route';
import { makeRequest, makeAuthRequest } from '../../helpers/request';
import { createTestUser, deleteTestUser } from '../../factories/user.factory';
import { createTestJWT } from '../../factories/token.factory';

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

describe('Security Integration (SEC)', () => {
    // SEC-AUTH-001: Broken Auth (No token)
    it('SEC-AUTH-001: access protected route without token → 401', async () => {
        const req = makeRequest('GET', '/api/auth/me');
        const res = await meGET(req);
        expect(res.status).toBe(401);
    });

    // SEC-AUTH-002: Invalid Token
    it('SEC-AUTH-002: access protected route with invalid token → 401', async () => {
        const req = makeAuthRequest('GET', '/api/auth/me', 'invalid.token.here');
        const res = await meGET(req);
        expect(res.status).toBe(401);
    });

    // SEC-SQL-001: Basic SQL Injection attempt in login
    it('SEC-SQL-001: SQL injection attempt in login email → 400 or 401 (handled by Zod/ORM)', async () => {
        const req = makeRequest('POST', '/api/auth/login', {
            body: { email: "' OR '1'='1", password: 'password' },
        });
        const res = await loginPOST(req);
        // Should be 400 because email validator won't accept this string
        expect(res.status).toBe(400);
    });

    // SEC-RATE-001: Multiple login attempts (Rate Limiting)
    it('SEC-RATE-001: repeated login attempts trigger rate limit → 429', async () => {
        // We already have unit tests for rate limiter logic, 
        // here we just verify the integration.
        // NOTE: Auth routes use the IP as key. In Vitest, request.headers.get('x-forwarded-for') might be null.
        // But login route uses it if available.

        const email = 'rate-limit-me@example.com';
        const makeLoginAttempt = () => makeRequest('POST', '/api/auth/login', {
            body: { email, password: 'wrong-password' },
            headers: { 'x-forwarded-for': '127.0.0.1' }
        });

        // The auth rate limit is usually set to 5 or 10 in config.
        // Let's fire 15 attempts.
        const attempts = [];
        for (let i = 0; i < 15; i++) {
            attempts.push(loginPOST(makeLoginAttempt()));
        }

        const results = await Promise.all(attempts);
        const has429 = results.some(r => r.status === 429);
        expect(has429).toBe(true);
    });
});
