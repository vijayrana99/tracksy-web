import { describe, it, expect } from 'vitest';
import { requireAuth } from '@/lib/auth/middleware';
import { createTestJWT, createExpiredJWT } from '../../factories/token.factory';

const userId = 'test-user-id-001';
const email = 'test@example.com';

function makeHeaders(entries: Record<string, string> = {}): Headers {
    return new Headers(entries);
}

describe('requireAuth (MW-AUTH)', () => {
    // MW-AUTH-001
    it('MW-AUTH-001: resolves with user payload for valid Bearer token', async () => {
        const token = await createTestJWT(userId, email);
        const headers = makeHeaders({ Authorization: `Bearer ${token}` });
        const user = await requireAuth(headers);
        expect(user.userId).toBe(userId);
        expect(user.email).toBe(email);
    });

    // MW-AUTH-002
    it('MW-AUTH-002: resolves with user payload from access_token cookie', async () => {
        const token = await createTestJWT(userId, email);
        const headers = makeHeaders({ cookie: `access_token=${token}` });
        const user = await requireAuth(headers);
        expect(user.userId).toBe(userId);
    });

    // MW-AUTH-003
    it('MW-AUTH-003: throws when no Authorization header and no cookie', async () => {
        const headers = makeHeaders();
        await expect(requireAuth(headers)).rejects.toThrow();
    });

    // MW-AUTH-004
    it('MW-AUTH-004: throws for expired token', async () => {
        const token = await createExpiredJWT(userId, email);
        const headers = makeHeaders({ Authorization: `Bearer ${token}` });
        await expect(requireAuth(headers)).rejects.toThrow();
    });

    // MW-AUTH-005
    it('MW-AUTH-005: throws for malformed Authorization header (no Bearer prefix)', async () => {
        const token = await createTestJWT(userId, email);
        const headers = makeHeaders({ Authorization: token });
        await expect(requireAuth(headers)).rejects.toThrow();
    });

    // MW-AUTH-006
    it('MW-AUTH-006: throws for Authorization with empty token', async () => {
        const headers = makeHeaders({ Authorization: 'Bearer ' });
        await expect(requireAuth(headers)).rejects.toThrow();
    });

    // MW-AUTH-007
    it('MW-AUTH-007: throws for token signed with wrong secret', async () => {
        // Manually build a JWT with wrong key
        const { SignJWT } = await import('jose');
        const wrongToken = await new SignJWT({ userId, email })
            .setProtectedHeader({ alg: 'HS256' })
            .setIssuedAt()
            .setExpirationTime('15m')
            .sign(new TextEncoder().encode('WRONG_SECRET_THAT_DOESNT_MATCH'));
        const headers = makeHeaders({ Authorization: `Bearer ${wrongToken}` });
        await expect(requireAuth(headers)).rejects.toThrow();
    });

    // MW-AUTH-008
    it('MW-AUTH-008: throws for alg:none attack token', async () => {
        // Craft a token with alg: none
        const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
        const payload = Buffer.from(JSON.stringify({ userId, email, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 900 })).toString('base64url');
        const unsecuredToken = `${header}.${payload}.`;
        const headers = makeHeaders({ Authorization: `Bearer ${unsecuredToken}` });
        await expect(requireAuth(headers)).rejects.toThrow();
    });
});
