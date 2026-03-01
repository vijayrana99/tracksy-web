import { describe, it, expect } from 'vitest';
import { validators } from '@/lib/validators';

const { domainSchema } = validators;

describe('domainSchema', () => {
    // VAL-DOM-001
    it('VAL-DOM-001: accepts a valid simple domain', () => {
        expect(domainSchema.safeParse('google.com').success).toBe(true);
    });

    // VAL-DOM-002
    it('VAL-DOM-002: accepts a valid subdomain', () => {
        expect(domainSchema.safeParse('news.bbc.co.uk').success).toBe(true);
    });

    // VAL-DOM-003
    it('VAL-DOM-003: rejects empty string', () => {
        const result = domainSchema.safeParse('');
        expect(result.success).toBe(false);
    });

    // VAL-DOM-004
    it('VAL-DOM-004: rejects domain exceeding 253 characters', () => {
        const long = 'a'.repeat(127) + '.' + 'b'.repeat(126); // 127 + 1 + 126 = 254
        const result = domainSchema.safeParse(long);
        expect(result.success).toBe(false);
    });

    // VAL-DOM-005
    it('VAL-DOM-005: rejects domains with uppercase letters', () => {
        const result = domainSchema.safeParse('Google.com');
        expect(result.success).toBe(false);
    });

    // VAL-DOM-006
    it('VAL-DOM-006: rejects domains with spaces', () => {
        const result = domainSchema.safeParse('google .com');
        expect(result.success).toBe(false);
    });

    // VAL-DOM-007
    it('VAL-DOM-007: rejects domains starting with a hyphen', () => {
        const result = domainSchema.safeParse('-google.com');
        expect(result.success).toBe(false);
    });

    // VAL-DOM-008
    it('VAL-DOM-008: rejects domains ending with a hyphen', () => {
        const result = domainSchema.safeParse('google-.com');
        expect(result.success).toBe(false);
    });

    // VAL-DOM-009
    it('VAL-DOM-009: rejects domains with invalid characters', () => {
        const result = domainSchema.safeParse('google<script>.com');
        expect(result.success).toBe(false);
    });

    // VAL-DOM-010
    it('VAL-DOM-010: accepts numeric subdomains (e.g. 192.168.1.1-style)', () => {
        expect(domainSchema.safeParse('192.168.1.1').success).toBe(true);
    });
});
