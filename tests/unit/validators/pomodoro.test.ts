import { describe, it, expect } from 'vitest';
import { validators } from '@/lib/validators';

const { pomodoro } = validators;

describe('pomodoro.sessions.post', () => {
    const validBase = { startedAt: '2024-01-01T09:00:00Z' };

    // VAL-POMO-001
    it('VAL-POMO-001: applies default values for cyclesTarget, workSeconds, restSeconds', () => {
        const result = pomodoro.sessions.post.safeParse(validBase);
        expect(result.success).toBe(true);
        if (result.success) {
            expect(result.data.cyclesTarget).toBe(4);
            expect(result.data.workSeconds).toBe(1500);
            expect(result.data.restSeconds).toBe(300);
        }
    });

    // VAL-POMO-002
    it('VAL-POMO-002: transforms startedAt string to Date object', () => {
        const result = pomodoro.sessions.post.safeParse(validBase);
        expect(result.success).toBe(true);
        if (result.success) {
            expect(result.data.startedAt).toBeInstanceOf(Date);
        }
    });

    // VAL-POMO-003
    it('VAL-POMO-003: rejects missing startedAt', () => {
        const result = pomodoro.sessions.post.safeParse({});
        expect(result.success).toBe(false);
    });

    // VAL-POMO-004
    it('VAL-POMO-004: rejects cyclesTarget < 1', () => {
        const result = pomodoro.sessions.post.safeParse({ ...validBase, cyclesTarget: 0 });
        expect(result.success).toBe(false);
    });

    // VAL-POMO-005
    it('VAL-POMO-005: rejects workSeconds < 1', () => {
        const result = pomodoro.sessions.post.safeParse({ ...validBase, workSeconds: 0 });
        expect(result.success).toBe(false);
    });

    // VAL-POMO-006
    it('VAL-POMO-006: accepts custom non-default values', () => {
        const result = pomodoro.sessions.post.safeParse({
            startedAt: '2024-01-01T09:00:00Z',
            cyclesTarget: 8,
            workSeconds: 3000,
            restSeconds: 600,
        });
        expect(result.success).toBe(true);
        if (result.success) {
            expect(result.data.cyclesTarget).toBe(8);
            expect(result.data.workSeconds).toBe(3000);
            expect(result.data.restSeconds).toBe(600);
        }
    });
});

describe('pomodoro.sessions.patch', () => {
    // VAL-POMO-007
    it('VAL-POMO-007: accepts valid patch with completed status', () => {
        const result = pomodoro.sessions.patch.safeParse({
            status: 'completed',
            endedAt: '2024-01-01T10:00:00Z',
            cyclesCompleted: 4,
        });
        expect(result.success).toBe(true);
    });

    // VAL-POMO-008
    it('VAL-POMO-008: accepts valid patch with cancelled status', () => {
        const result = pomodoro.sessions.patch.safeParse({ status: 'cancelled' });
        expect(result.success).toBe(true);
    });

    // VAL-POMO-009
    it('VAL-POMO-009: rejects invalid status value', () => {
        const result = pomodoro.sessions.patch.safeParse({ status: 'flying' });
        expect(result.success).toBe(false);
    });

    // VAL-POMO-010
    it('VAL-POMO-010: transforms endedAt string to Date when provided', () => {
        const result = pomodoro.sessions.patch.safeParse({
            status: 'completed',
            endedAt: '2024-01-01T10:00:00Z',
        });
        expect(result.success).toBe(true);
        if (result.success && result.data.endedAt) {
            expect(result.data.endedAt).toBeInstanceOf(Date);
        }
    });
});
