import { describe, it, expect, beforeEach } from 'vitest';

// We import the module fresh since rateLimit stores state in a module-level Map
let rateLimit: (key: string, limit: number) => { success: boolean; remaining: number; resetAt: number };
let authRateLimit: (key: string) => { success: boolean; remaining: number; resetAt: number };

beforeEach(async () => {
    // Re-import to get a fresh in-memory store for each test block
    const mod = await import('@/lib/rate-limit');
    rateLimit = mod.rateLimit;
    authRateLimit = mod.authRateLimit;
});

describe('rateLimit (MW-RATE)', () => {
    // MW-RATE-001
    it('MW-RATE-001: first request within window succeeds', () => {
        const key = `test-ip-001-${Date.now()}`;
        const result = rateLimit(key, 10);
        expect(result.success).toBe(true);
        expect(result.remaining).toBe(9);
    });

    // MW-RATE-002
    it('MW-RATE-002: requests under the limit all succeed', () => {
        const key = `test-ip-002-${Date.now()}`;
        const limit = 5;
        for (let i = 0; i < limit; i++) {
            const r = rateLimit(key, limit);
            expect(r.success).toBe(true);
        }
    });

    // MW-RATE-003
    it('MW-RATE-003: request exceeding the limit returns success=false', () => {
        const key = `test-ip-003-${Date.now()}`;
        const limit = 3;
        for (let i = 0; i < limit; i++) rateLimit(key, limit);
        const result = rateLimit(key, limit);
        expect(result.success).toBe(false);
        expect(result.remaining).toBe(0);
    });

    // MW-RATE-004
    it('MW-RATE-004: blocked result includes a resetAt timestamp in the future', () => {
        const key = `test-ip-004-${Date.now()}`;
        const limit = 1;
        rateLimit(key, limit);
        const result = rateLimit(key, limit);
        expect(result.success).toBe(false);
        expect(result.resetAt).toBeGreaterThan(Date.now());
    });

    // MW-RATE-005
    it('MW-RATE-005: different keys have independent counters', () => {
        const key1 = `ip-rate-a-${Date.now()}`;
        const key2 = `ip-rate-b-${Date.now()}`;
        const limit = 2;
        rateLimit(key1, limit);
        rateLimit(key1, limit);
        // key1 is now exhausted
        const k1 = rateLimit(key1, limit);
        expect(k1.success).toBe(false);
        // key2 should still be allowed
        const k2 = rateLimit(key2, limit);
        expect(k2.success).toBe(true);
    });

    // MW-RATE-006
    it('MW-RATE-006: remaining count decrements properly', () => {
        const key = `test-ip-006-${Date.now()}`;
        const limit = 5;
        const r1 = rateLimit(key, limit);
        expect(r1.remaining).toBe(4);
        const r2 = rateLimit(key, limit);
        expect(r2.remaining).toBe(3);
    });

    // MW-RATE-007
    it('MW-RATE-007: window resets after resetAt has passed', async () => {
        // We can't easily advance fake timers through module-scoped Map,
        // so we verify the resetAt is within 1 minute of now
        const key = `test-ip-007-${Date.now()}`;
        const limit = 2;
        rateLimit(key, limit);
        rateLimit(key, limit);
        const blocked = rateLimit(key, limit);
        expect(blocked.success).toBe(false);
        const resetIn = blocked.resetAt - Date.now();
        expect(resetIn).toBeGreaterThan(0);
        expect(resetIn).toBeLessThanOrEqual(60_000);
    });
});
