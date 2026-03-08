import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { db } from '@/lib/db/client';
import { activityIntervals, hourlyActivity } from '@/lib/db/schema';
import { upsertHourlyActivity } from '@/lib/sync/upsert';
import { createTestUser, deleteTestUser } from '../../factories/user.factory';
import { eq, and } from 'drizzle-orm';

describe('Activity Filtering Integration', () => {
    let userId: string;

    beforeAll(async () => {
        const { user } = await createTestUser();
        userId = user.id;
    });

    afterAll(async () => {
        await deleteTestUser(userId);
    });

    it('should filter out zero-duration intervals from hourly aggregation', async () => {
        const domain = 'zero-duration.com';
        // Use UTC to match setUTCHours(0,0,0,0) behavior in upsert.ts
        const date = new Date();
        date.setUTCHours(0, 0, 0, 0);

        // 1. Insert a zero-duration interval
        const start1 = new Date(date);
        start1.setUTCHours(10, 0, 0, 0);
        await db.insert(activityIntervals).values({
            userId,
            domain,
            date,
            startedAt: start1,
            endedAt: start1, // 0 seconds
        });

        // 2. Insert a valid interval
        const start2 = new Date(date);
        start2.setUTCHours(11, 0, 0, 0);
        const end2 = new Date(start2);
        end2.setUTCSeconds(end2.getUTCSeconds() + 10);
        await db.insert(activityIntervals).values({
            userId,
            domain,
            date,
            startedAt: start2,
            endedAt: end2, // 10 seconds
        });

        // 3. Run upsertHourlyActivity
        await upsertHourlyActivity(userId, [date]);

        // 4. Check hourlyActivity results
        const results = await db
            .select()
            .from(hourlyActivity)
            .where(eq(hourlyActivity.userId, userId));

        const relevantResults = results.filter(r => r.domain === domain);

        // Should only have one row for hour 11
        expect(relevantResults.length).toBe(1);
        expect(relevantResults[0].hour).toBe(11);
        expect(Number(relevantResults[0].timeSeconds)).toBe(10);

        const hour10 = relevantResults.find(r => r.hour === 10);
        expect(hour10).toBeUndefined();
    });
});
