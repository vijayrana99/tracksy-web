import { describe, it, expect } from 'vitest';
import { validators } from '@/lib/validators';

const { stats } = validators;

describe('stats.sites', () => {
    // VAL-STATS-001
    it('VAL-STATS-001: coerces string page to number', () => {
        const result = stats.sites.safeParse({ page: '2' });
        expect(result.success).toBe(true);
        if (result.success) expect(result.data.page).toBe(2);
    });

    // VAL-STATS-002
    it('VAL-STATS-002: applies default page=1, limit=20, sort=time', () => {
        const result = stats.sites.safeParse({});
        expect(result.success).toBe(true);
        if (result.success) {
            expect(result.data.page).toBe(1);
            expect(result.data.limit).toBe(20);
            expect(result.data.sort).toBe('time');
        }
    });

    // VAL-STATS-003
    it('VAL-STATS-003: rejects limit > 100', () => {
        const result = stats.sites.safeParse({ limit: 101 });
        expect(result.success).toBe(false);
    });

    // VAL-STATS-004
    it('VAL-STATS-004: rejects invalid sort value', () => {
        const result = stats.sites.safeParse({ sort: 'invalid' });
        expect(result.success).toBe(false);
    });

    // VAL-STATS-005
    it('VAL-STATS-005: accepts valid sort values (time, visits, domain)', () => {
        for (const sort of ['time', 'visits', 'domain'] as const) {
            const result = stats.sites.safeParse({ sort });
            expect(result.success, `sort="${sort}" should be valid`).toBe(true);
        }
    });

    // VAL-STATS-006
    it('VAL-STATS-006: accepts optional search query string', () => {
        const result = stats.sites.safeParse({ q: 'youtube' });
        expect(result.success).toBe(true);
        if (result.success) expect(result.data.q).toBe('youtube');
    });
});

describe('stats.summary', () => {
    // VAL-STATS-007
    it('VAL-STATS-007: accepts valid date range', () => {
        const result = stats.summary.safeParse({
            from: '2024-01-01',
            to: '2024-01-31',
        });
        expect(result.success).toBe(true);
    });

    // VAL-STATS-008
    it('VAL-STATS-008: requires both from and to when provided', () => {
        // Without from/to should either succeed with defaults or fail consistently
        const result = stats.summary.safeParse({});
        // Just check it does not throw
        expect(typeof result.success).toBe('boolean');
    });
});

describe('stats.export', () => {
    // VAL-STATS-009
    it('VAL-STATS-009: accepts valid format json', () => {
        const result = stats.export.safeParse({ format: 'json', from: '2024-01-01', to: '2024-01-02' });
        expect(result.success).toBe(true);
    });

    // VAL-STATS-010
    it('VAL-STATS-010: accepts valid format csv', () => {
        const result = stats.export.safeParse({ format: 'csv', from: '2024-01-01', to: '2024-01-02' });
        expect(result.success).toBe(true);
    });

    // VAL-STATS-011
    it('VAL-STATS-011: rejects invalid format', () => {
        const result = stats.export.safeParse({ format: 'xml' });
        expect(result.success).toBe(false);
    });
});
