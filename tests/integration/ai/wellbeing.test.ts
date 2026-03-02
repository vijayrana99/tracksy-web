import { describe, it, expect, beforeEach } from 'vitest';
import { POST, GET } from '@/app/api/wellbeing/checkins/route';
import { db } from '@/lib/db/client';
import { wellbeingCheckins, users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { SignJWT } from 'jose';
import { NextRequest } from 'next/server';

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'test-secret');

async function makeAuthRequest(method: string, url: string, token: string, options: any = {}) {
    const fullUrl = `http://localhost:3000${url}`;
    return new NextRequest(fullUrl, {
        method,
        headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            ...options.headers,
        },
        body: options.body ? JSON.stringify(options.body) : null,
    });
}

describe('Wellbeing Check-ins API', () => {
    let userId: string;
    let token: string;

    beforeEach(async () => {
        // Setup test user
        const [user] = await db.insert(users).values({
            email: `test-wellbeing-${Date.now()}@example.com`,
            fullName: 'Wellbeing Tester',
        }).returning();
        userId = user.id;
        token = await new SignJWT({ userId })
            .setProtectedHeader({ alg: 'HS256' })
            .sign(JWT_SECRET);
    });

    it('AI-WELL-001: creates a wellbeing check-in → 201', async () => {
        const req = await makeAuthRequest('POST', '/api/wellbeing/checkins', token, {
            body: { mood: 3, energy: 2, stress: 1, notes: 'Feeling great' },
        });
        const res = await POST(req);
        expect(res.status).toBe(201);

        const body = await res.json();
        expect(body.checkin.mood).toBe(3);
    });

    it('AI-WELL-002: fetches check-ins for user → 200', async () => {
        await db.insert(wellbeingCheckins).values({
            userId,
            mood: 2,
            energy: 2,
            stress: 2,
        });

        const req = await makeAuthRequest('GET', '/api/wellbeing/checkins', token);
        const res = await GET(req);
        expect(res.status).toBe(200);

        const body = await res.json();
        expect(body.checkins.length).toBeGreaterThan(0);
    });

    it('AI-WELL-003: validation fails for invalid mood → 422', async () => {
        const req = await makeAuthRequest('POST', '/api/wellbeing/checkins', token, {
            body: { mood: 5, energy: 2, stress: 1 },
        });
        const res = await POST(req);
        expect(res.status).toBe(422);
    });
});
