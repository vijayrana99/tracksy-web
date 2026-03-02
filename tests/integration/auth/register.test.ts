/**
 * AUTH: Register Route Integration Tests
 * Covers AUTH-REG-001 → AUTH-REG-012
 *
 * These tests import the route handler directly and invoke it with
 * a plain Request object (matching the actual handler signature).
 *
 * NOTE: These tests require a running PostgreSQL test database.
 * Set DATABASE_URL in .env.test.
 */

import { describe, it, expect, afterEach, vi } from 'vitest';
import { POST } from '@/app/api/auth/register/route';
import { makeRequest } from '../../helpers/request';
import { db } from '@/lib/db/client';
import { users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

const cleanup: string[] = [];

afterEach(async () => {
    for (const email of cleanup) {
        await db.delete(users).where(eq(users.email, email.toLowerCase())).catch(() => { });
    }
    cleanup.length = 0;
});

function uniqueEmail() {
    return `test-reg-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
}

describe('POST /api/auth/register (AUTH-REG)', () => {
    // AUTH-REG-001
    it('AUTH-REG-001: registers a new user successfully → 200', async () => {
        const email = uniqueEmail();
        cleanup.push(email);
        const req = makeRequest('POST', '/api/auth/register', {
            body: { email, password: 'Password123!' },
        });
        const res = await POST(req);
        const body = await res.json();
        expect(res.status).toBe(200);
        expect(body).toHaveProperty('user');
        expect(body.user.email).toBe(email.toLowerCase());
        expect(body).toHaveProperty('accessToken');
        expect(body).toHaveProperty('refreshToken');
    });

    // AUTH-REG-002
    it('AUTH-REG-002: returns user object with expected fields', async () => {
        const email = uniqueEmail();
        cleanup.push(email);
        const req = makeRequest('POST', '/api/auth/register', {
            body: { email, password: 'Password123!', fullName: 'Alice' },
        });
        const res = await POST(req);
        const body = await res.json();
        expect(res.status).toBe(200);
        expect(body.user).toMatchObject({
            email: email.toLowerCase(),
            fullName: 'Alice',
        });
        expect(body.user).toHaveProperty('id');
        expect(body.user).toHaveProperty('createdAt');
    });

    // AUTH-REG-003
    it('AUTH-REG-003: duplicate email returns 409', async () => {
        const email = uniqueEmail();
        cleanup.push(email);
        const payload = { email, password: 'Password123!' };
        await POST(makeRequest('POST', '/api/auth/register', { body: payload }));
        const res = await POST(makeRequest('POST', '/api/auth/register', { body: payload }));
        expect(res.status).toBe(409);
        const body = await res.json();
        expect(body.error).toMatch(/already in use/i);
    });

    // AUTH-REG-004
    it('AUTH-REG-004: invalid email format returns 400', async () => {
        const req = makeRequest('POST', '/api/auth/register', {
            body: { email: 'not-an-email', password: 'Password123!' },
        });
        const res = await POST(req);
        expect(res.status).toBe(400);
    });

    // AUTH-REG-005
    it('AUTH-REG-005: password shorter than 8 chars returns 400', async () => {
        const req = makeRequest('POST', '/api/auth/register', {
            body: { email: uniqueEmail(), password: 'short' },
        });
        const res = await POST(req);
        expect(res.status).toBe(400);
    });

    // AUTH-REG-006
    it('AUTH-REG-006: missing email returns 400', async () => {
        const req = makeRequest('POST', '/api/auth/register', {
            body: { password: 'Password123!' },
        });
        const res = await POST(req);
        expect(res.status).toBe(400);
    });

    // AUTH-REG-007
    it('AUTH-REG-007: missing password returns 400', async () => {
        const req = makeRequest('POST', '/api/auth/register', {
            body: { email: uniqueEmail() },
        });
        const res = await POST(req);
        expect(res.status).toBe(400);
    });

    // AUTH-REG-008
    it('AUTH-REG-008: empty body returns 400', async () => {
        const req = makeRequest('POST', '/api/auth/register', { body: {} });
        const res = await POST(req);
        expect(res.status).toBe(400);
    });

    // AUTH-REG-009
    it('AUTH-REG-009: invalid JSON body returns 400', async () => {
        const req = new Request('http://localhost:3000/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: 'not valid json',
        });
        const res = await POST(req);
        expect(res.status).toBe(400);
        const body = await res.json();
        expect(body.error).toMatch(/invalid json/i);
    });

    // AUTH-REG-010
    it('AUTH-REG-010: email is stored in lowercase', async () => {
        const email = `Upper-${Date.now()}@Example.COM`;
        cleanup.push(email.toLowerCase());
        const req = makeRequest('POST', '/api/auth/register', {
            body: { email, password: 'Password123!' },
        });
        const res = await POST(req);
        const body = await res.json();
        expect(res.status).toBe(200);
        expect(body.user.email).toBe(email.toLowerCase());
    });

    // AUTH-REG-011
    it('AUTH-REG-011: response sets httpOnly access_token cookie', async () => {
        const email = uniqueEmail();
        cleanup.push(email);
        const req = makeRequest('POST', '/api/auth/register', {
            body: { email, password: 'Password123!' },
        });
        const res = await POST(req);
        expect(res.status).toBe(200);
        const setCookie = res.headers.get('set-cookie');
        expect(setCookie).toContain('access_token=');
        expect(setCookie).toContain('HttpOnly');
    });

    // AUTH-REG-012
    it('AUTH-REG-012: registration disabled returns 403', async () => {
        const original = process.env.FEATURE_REGISTRATION;
        process.env.FEATURE_REGISTRATION = 'false';
        // Need to re-import the config to pick up new env var
        vi.resetModules(); // reset module cache
        const { POST: POST2 } = await import('@/app/api/auth/register/route');
        const req = makeRequest('POST', '/api/auth/register', {
            body: { email: uniqueEmail(), password: 'Password123!' },
        });
        const res = await POST2(req);
        process.env.FEATURE_REGISTRATION = original;
        expect(res.status).toBe(403);
    });
});
