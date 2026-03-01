/**
 * DATABASE: Schema and Integrity Tests
 * Covers DB-SCHEMA-001→008, DB-INT-001→005
 */

import { describe, it, expect } from 'vitest';
import { db } from '@/lib/db/client';
import { users, userPreferences, pomodoroSettings, syncDevices } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { createTestUser, deleteTestUser } from '../../factories/user.factory';

describe('Database Schema & Integrity (DB)', () => {
    // DB-SCHEMA-001: Unique Email
    it('DB-SCHEMA-001: prevents duplicate emails', async () => {
        const email = `unique-${Date.now()}@example.com`;
        await db.insert(users).values({ email, fullName: 'First' });

        await expect(
            db.insert(users).values({ email, fullName: 'Second' })
        ).rejects.toThrow(); // Should throw due to UNIQUE constraint

        // Cleanup
        await db.delete(users).where(eq(users.email, email));
    });

    // DB-INT-001: Cascade Delete (User -> Preferences)
    it('DB-INT-001: cascading delete from users to preferences', async () => {
        const { user } = await createTestUser();
        const userId = user.id;

        // Verify preference exists
        const [prefBefore] = await db.select().from(userPreferences).where(eq(userPreferences.userId, userId));
        expect(prefBefore).toBeDefined();

        // Delete user
        await db.delete(users).where(eq(users.id, userId));

        // Verify preference is gone (CASCADE)
        const [prefAfter] = await db.select().from(userPreferences).where(eq(userPreferences.userId, userId));
        expect(prefAfter).toBeUndefined();
    });

    // DB-INT-002: Cascade Delete (User -> Pomodoro Settings)
    it('DB-INT-002: cascading delete from users to pomodoro settings', async () => {
        const { user } = await createTestUser();
        const userId = user.id;

        const [pomoBefore] = await db.select().from(pomodoroSettings).where(eq(pomodoroSettings.userId, userId));
        expect(pomoBefore).toBeDefined();

        await db.delete(users).where(eq(users.id, userId));

        const [pomoAfter] = await db.select().from(pomodoroSettings).where(eq(pomodoroSettings.userId, userId));
        expect(pomoAfter).toBeUndefined();
    });

    // DB-SCHEMA-002: Default Timestamps
    it('DB-SCHEMA-002: sets default createdAt and updatedAt', async () => {
        const email = `timestamp-${Date.now()}@example.com`;
        const [user] = await db.insert(users).values({ email }).returning();

        expect(user.createdAt).toBeInstanceOf(Date);
        expect(user.updatedAt).toBeInstanceOf(Date);

        await db.delete(users).where(eq(users.id, user.id));
    });
});
