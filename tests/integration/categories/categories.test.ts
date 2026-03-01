/**
 * CATEGORIES: Site Categories Integration Tests
 * Covers CAT-LIST, CAT-SET, CAT-DEL
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { GET } from '@/app/api/categories/route';
import { PUT, DELETE } from '@/app/api/categories/[domain]/route';
import { makeAuthRequest } from '../../helpers/request';
import { createTestUser, deleteTestUser } from '../../factories/user.factory';
import { createTestJWT } from '../../factories/token.factory';
import { db } from '@/lib/db/client';
import { siteCategories } from '@/lib/db/schema';
import { and, eq } from 'drizzle-orm';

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

describe('Site Categories (CAT)', () => {
    const domain = 'test-category-domain.com';

    // CAT-SET
    it('CAT-SET: sets category for a domain → 200', async () => {
        const req = makeAuthRequest('PUT', `/api/categories/${domain}`, token, {
            body: { category: 'Social' },
        });
        const res = await PUT(req, { params: Promise.resolve({ domain }) });
        expect(res.status).toBe(200);

        const [cat] = await db
            .select()
            .from(siteCategories)
            .where(and(eq(siteCategories.userId, userId), eq(siteCategories.domain, domain)))
            .limit(1);
        expect(cat.category).toBe('Social');
    });

    // CAT-LIST
    it('CAT-LIST: lists categories → 200', async () => {
        const req = makeAuthRequest('GET', '/api/categories', token);
        const res = await GET(req);
        const body = await res.json();

        expect(res.status).toBe(200);
        expect(Array.isArray(body)).toBe(true);
        const found = body.find((c: any) => c.domain === domain);
        expect(found.category).toBe('Social');
    });

    // CAT-DEL
    it('CAT-DEL: deletes category for a domain → 200', async () => {
        const req = makeAuthRequest('DELETE', `/api/categories/${domain}`, token);
        const res = await DELETE(req, { params: Promise.resolve({ domain }) });
        expect(res.status).toBe(200);

        const cats = await db
            .select()
            .from(siteCategories)
            .where(and(eq(siteCategories.userId, userId), eq(siteCategories.domain, domain)));
        expect(cats).toHaveLength(0);
    });
});
