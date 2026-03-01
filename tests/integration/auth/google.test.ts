/**
 * AUTH: Google Auth Route Integration Tests
 * Covers AUTH-GOOGLE-001 → AUTH-GOOGLE-010
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { POST } from '@/app/api/auth/google/route';
import { makeRequest } from '../../helpers/request';
import { db } from '@/lib/db/client';
import { users, oauthAccounts } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import * as jwt from '@/lib/auth/jwt';

vi.mock('@/lib/auth/jwt', async () => {
    const actual = await vi.importActual<typeof jwt>('@/lib/auth/jwt');
    return {
        ...actual,
        verifyGoogleToken: vi.fn(),
    };
});

const cleanup: string[] = [];

beforeEach(() => {
    vi.clearAllMocks();
});

afterEach(async () => {
    for (const email of cleanup) {
        const [user] = await db.select({ id: users.id }).from(users).where(eq(users.email, email.toLowerCase())).limit(1);
        if (user) {
            await db.delete(users).where(eq(users.id, user.id));
        }
    }
    cleanup.length = 0;
});

describe('POST /api/auth/google (AUTH-GOOGLE)', () => {
    // AUTH-GOOGLE-001
    it('AUTH-GOOGLE-001: successful google login with new user → 200', async () => {
        const email = `google-new-${Date.now()}@example.com`;
        cleanup.push(email);

        (jwt.verifyGoogleToken as any).mockResolvedValue({
            userId: `google-uid-${Date.now()}`,
            email,
        });

        const req = makeRequest('POST', '/api/auth/google', {
            body: { idToken: 'valid-google-token' },
        });

        const res = await POST(req);
        const body = await res.json();

        expect(res.status).toBe(200);
        expect(body.user.email).toBe(email.toLowerCase());
        expect(body).toHaveProperty('accessToken');
        expect(body).toHaveProperty('refreshToken');
    });

    // AUTH-GOOGLE-002
    it('AUTH-GOOGLE-002: successful google login with existing user (OAuth linked) → 200', async () => {
        const email = `google-existing-${Date.now()}@example.com`;
        cleanup.push(email);
        const googleUid = `google-uid-${Date.now()}`;

        // Create user and oauth link
        const [user] = await db.insert(users).values({
            email: email.toLowerCase(),
            emailVerified: new Date(),
        }).returning();

        await db.insert(oauthAccounts).values({
            userId: user.id,
            provider: 'google',
            providerUid: googleUid,
        });

        (jwt.verifyGoogleToken as any).mockResolvedValue({
            userId: googleUid,
            email,
        });

        const req = makeRequest('POST', '/api/auth/google', {
            body: { idToken: 'valid-google-token' },
        });

        const res = await POST(req);
        const body = await res.json();

        expect(res.status).toBe(200);
        expect(body.user.id).toBe(user.id);
    });

    // AUTH-GOOGLE-003
    it('AUTH-GOOGLE-003: linking google to existing email account → 200', async () => {
        const email = `email-exists-${Date.now()}@example.com`;
        cleanup.push(email);
        const googleUid = `google-uid-${Date.now()}`;

        // Create user via email/password
        const [user] = await db.insert(users).values({
            email: email.toLowerCase(),
            passwordHash: 'somehash',
        }).returning();

        (jwt.verifyGoogleToken as any).mockResolvedValue({
            userId: googleUid,
            email,
        });

        const req = makeRequest('POST', '/api/auth/google', {
            body: { idToken: 'valid-google-token' },
        });

        const res = await POST(req);
        expect(res.status).toBe(200);

        // Verify OAuth link created
        const links = await db.select().from(oauthAccounts).where(eq(oauthAccounts.userId, user.id));
        expect(links).toHaveLength(1);
        expect(links[0].providerUid).toBe(googleUid);
    });

    // AUTH-GOOGLE-004
    it('AUTH-GOOGLE-004: invalid idToken → 401', async () => {
        (jwt.verifyGoogleToken as any).mockRejectedValue(new Error('Invalid token'));

        const req = makeRequest('POST', '/api/auth/google', {
            body: { idToken: 'invalid-token' },
        });

        const res = await POST(req);
        expect(res.status).toBe(401);
    });

    // AUTH-GOOGLE-005
    it('AUTH-GOOGLE-005: missing idToken → 400', async () => {
        const req = makeRequest('POST', '/api/auth/google', {
            body: { deviceId: 'dev123' },
        });

        const res = await POST(req);
        expect(res.status).toBe(400);
    });

    // AUTH-GOOGLE-006
    it('AUTH-GOOGLE-006: google auth disabled → 403', async () => {
        const original = process.env.FEATURE_GOOGLE_AUTH;
        process.env.FEATURE_GOOGLE_AUTH = 'false';
        vi.resetModules();

        const { POST: POST2 } = await import('@/app/api/auth/google/route');

        const req = makeRequest('POST', '/api/auth/google', {
            body: { idToken: 'token' },
        });

        const res = await POST2(req);
        process.env.FEATURE_GOOGLE_AUTH = original;

        expect(res.status).toBe(403);
    });
});
