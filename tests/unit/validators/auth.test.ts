import { describe, it, expect } from 'vitest';
import { validators } from '@/lib/validators';

const { auth } = validators;

describe('auth.register', () => {
    const valid = { email: 'user@example.com', password: 'password123' };

    // VAL-AUTH-001
    it('VAL-AUTH-001: accepts valid registration payload', () => {
        expect(auth.register.safeParse(valid).success).toBe(true);
    });

    // VAL-AUTH-002
    it('VAL-AUTH-002: accepts valid payload with optional fullName', () => {
        const result = auth.register.safeParse({ ...valid, fullName: 'Alice' });
        expect(result.success).toBe(true);
        if (result.success) expect(result.data.fullName).toBe('Alice');
    });

    // VAL-AUTH-003
    it('VAL-AUTH-003: rejects password shorter than 8 chars', () => {
        const result = auth.register.safeParse({ ...valid, password: '1234567' });
        expect(result.success).toBe(false);
    });

    // VAL-AUTH-004
    it('VAL-AUTH-004: rejects invalid email format', () => {
        const result = auth.register.safeParse({ ...valid, email: 'not-an-email' });
        expect(result.success).toBe(false);
    });

    // VAL-AUTH-005
    it('VAL-AUTH-005: rejects missing email', () => {
        const result = auth.register.safeParse({ password: 'password123' });
        expect(result.success).toBe(false);
    });

    // VAL-AUTH-006
    it('VAL-AUTH-006: rejects missing password', () => {
        const result = auth.register.safeParse({ email: 'user@example.com' });
        expect(result.success).toBe(false);
    });
});

describe('auth.login', () => {
    const valid = { email: 'user@example.com', password: 'anypassword' };

    // VAL-AUTH-007
    it('VAL-AUTH-007: accepts valid login payload', () => {
        expect(auth.login.safeParse(valid).success).toBe(true);
    });

    // VAL-AUTH-008
    it('VAL-AUTH-008: accepts any non-empty password string for login', () => {
        const result = auth.login.safeParse({ email: 'user@example.com', password: 'x' });
        expect(result.success).toBe(true);
    });

    // VAL-AUTH-009
    it('VAL-AUTH-009: rejects invalid email format on login', () => {
        const result = auth.login.safeParse({ email: 'bademail', password: 'pass' });
        expect(result.success).toBe(false);
    });

    // VAL-AUTH-010
    it('VAL-AUTH-010: rejects empty login payload', () => {
        const result = auth.login.safeParse({});
        expect(result.success).toBe(false);
    });
});

describe('auth.refresh', () => {
    // VAL-AUTH-011
    it('VAL-AUTH-011: accepts valid refresh payload with deviceId', () => {
        const result = auth.refresh.safeParse({ deviceId: 'device-abc-123', refreshToken: 'rt-123' });
        expect(result.success).toBe(true);
    });

    // VAL-AUTH-012
    it('VAL-AUTH-012: accepts refresh payload without deviceId (it is optional)', () => {
        const result = auth.refresh.safeParse({ refreshToken: 'rt-456' });
        expect(result.success).toBe(true);
    });
});
