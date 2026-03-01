/**
 * SETTINGS: Advanced Settings Integration Tests
 * Covers SET-BLOCK, SET-LIMIT, SET-NOTIF, SET-DEFER
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { PUT as blockedPUT } from '@/app/api/settings/blocked/route';
import { PUT as limitsPUT } from '@/app/api/settings/limits/route';
import { PUT as notificationsPUT } from '@/app/api/settings/notifications/route';
import { PUT as deferralsPUT } from '@/app/api/settings/deferrals/route';
import { makeAuthRequest } from '../../helpers/request';
import { createTestUser, deleteTestUser } from '../../factories/user.factory';
import { createTestJWT } from '../../factories/token.factory';
import { db } from '@/lib/db/client';
import { blockedDomains, timeRestrictions, timeNotifications, blockDeferrals, notificationSettings } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

let userId: string;
let token: string;

beforeAll(async () => {
    const { user } = await createTestUser();
    userId = user.id;
    token = await createTestJWT(userId, user.email);
});

afterAll(async () => {
    await deleteTestUser(userId);
});

describe('Advanced Settings Integration (SET-ADV)', () => {
    describe('PUT /api/settings/blocked', () => {
        // SET-BLOCK
        it('SET-BLOCK: updating blocked domains → 200', async () => {
            const domains = ['facebook.com', 'reddit.com'];
            const req = makeAuthRequest('PUT', '/api/settings/blocked', token, {
                body: { domains },
            });
            const res = await blockedPUT(req);
            const body = await res.json();

            expect(res.status).toBe(200);
            expect(body.count).toBe(2);

            const dbDomains = await db.select().from(blockedDomains).where(eq(blockedDomains.userId, userId));
            expect(dbDomains).toHaveLength(2);
            expect(dbDomains.map(d => d.domain)).toContain('facebook.com');
        });
    });

    describe('PUT /api/settings/limits', () => {
        // SET-LIMIT
        it('SET-LIMIT: updating time restrictions → 200', async () => {
            const restrictions = [{ domain: 'youtube.com', limitSeconds: 3600 }];
            const req = makeAuthRequest('PUT', '/api/settings/limits', token, {
                body: { restrictions },
            });
            const res = await limitsPUT(req);
            const body = await res.json();

            expect(res.status).toBe(200);
            expect(body.count).toBe(1);

            const dbRestrictions = await db.select().from(timeRestrictions).where(eq(timeRestrictions.userId, userId));
            expect(dbRestrictions).toHaveLength(1);
            expect(dbRestrictions[0].domain).toBe('youtube.com');
            expect(dbRestrictions[0].limitSeconds).toBe(3600);
        });
    });

    describe('PUT /api/settings/notifications', () => {
        // SET-NOTIF
        it('SET-NOTIF: updating notification settings → 200', async () => {
            const notifications = [{ domain: 'twitter.com', thresholdSeconds: 1800, customMessage: 'Enough scrolling!' }];
            const globalMessage = 'Focus time!';
            const req = makeAuthRequest('PUT', '/api/settings/notifications', token, {
                body: { notifications, globalMessage },
            });
            const res = await notificationsPUT(req);
            const body = await res.json();

            expect(res.status).toBe(200);
            expect(body.ok).toBe(true);

            const dbNotifs = await db.select().from(timeNotifications).where(eq(timeNotifications.userId, userId));
            expect(dbNotifs).toHaveLength(1);
            expect(dbNotifs[0].domain).toBe('twitter.com');

            const [dbGlobal] = await db.select().from(notificationSettings).where(eq(notificationSettings.userId, userId)).limit(1);
            expect(dbGlobal.globalMessage).toBe(globalMessage);
        });
    });

    describe('PUT /api/settings/deferrals', () => {
        // SET-DEFER
        it('SET-DEFER: updating block deferrals → 200', async () => {
            const until = new Date(Date.now() + 3600000).toISOString();
            const deferrals = [{ domain: 'reddit.com', deferredUntil: until }];
            const req = makeAuthRequest('PUT', '/api/settings/deferrals', token, {
                body: { deferrals },
            });
            const res = await deferralsPUT(req);
            const body = await res.json();

            expect(res.status).toBe(200);
            expect(body.ok).toBe(true);

            const dbDeferrals = await db.select().from(blockDeferrals).where(eq(blockDeferrals.userId, userId));
            expect(dbDeferrals).toHaveLength(1);
            expect(dbDeferrals[0].domain).toBe('reddit.com');
        });
    });
});
