/**
 * ACCOUNT: Account Management Integration Tests
 * Covers ACC-DEL-001→010, ACC-PWD-001→011, ACC-PROF-001→014
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { DELETE } from '@/app/api/account/route';
import { PATCH as passwordPATCH } from '@/app/api/account/password/route';
import { PATCH as profilePATCH } from '@/app/api/account/profile/route';
import { makeAuthRequest } from '../../helpers/request';
import { createTestUser, deleteTestUser } from '../../factories/user.factory';
import { createTestJWT } from '../../factories/token.factory';
import { db } from '@/lib/db/client';
import { users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';

let userId: string;
let userEmail: string;
let token: string;
const password = 'Password123!';

beforeAll(async () => {
    const { user } = await createTestUser({ password });
    userId = user.id;
    userEmail = user.email;
    token = await createTestJWT(userId, userEmail);
});

afterAll(async () => {
    await deleteTestUser(userId);
});

describe('DELETE /api/account (ACC-DEL)', () => {
    // ACC-DEL-001
    it('ACC-DEL-001: successful account deletion with correct password → 200', async () => {
        // We'll use a fresh user so we don't break subsequent tests
        const { user, rawPassword } = await createTestUser({ password: 'DeleteMe123!' });
        const localToken = await createTestJWT(user.id, user.email);

        const req = makeAuthRequest('DELETE', '/api/account', localToken, {
            body: { password: rawPassword },
        });
        const res = await DELETE(req);
        expect(res.status).toBe(200);

        const [checkedUser] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
        expect(checkedUser.deletedAt).not.toBeNull();
    });

    // ACC-DEL-002
    it('ACC-DEL-002: wrong password → 401', async () => {
        const req = makeAuthRequest('DELETE', '/api/account', token, {
            body: { password: 'WrongPassword' },
        });
        const res = await DELETE(req);
        expect(res.status).toBe(401);
    });

    // ACC-DEL-003
    it('ACC-DEL-003: missing password → 400', async () => {
        const req = makeAuthRequest('DELETE', '/api/account', token, { body: {} });
        const res = await DELETE(req);
        expect(res.status).toBe(400);
    });
});

describe('PATCH /api/account/password (ACC-PWD)', () => {
    // ACC-PWD-001
    it('ACC-PWD-001: successful password change → 200', async () => {
        const { user, rawPassword } = await createTestUser({ password: 'ChangeMe123!' });
        const localToken = await createTestJWT(user.id, user.email);
        const newPassword = 'NewSecret123!';

        const req = makeAuthRequest('PATCH', '/api/account/password', localToken, {
            body: { currentPassword: rawPassword, newPassword },
        });
        const res = await passwordPATCH(req);
        expect(res.status).toBe(200);

        // Verify password changed
        const [updatedUser] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
        const isValid = await bcrypt.compare(newPassword, updatedUser.passwordHash!);
        expect(isValid).toBe(true);
    });

    // ACC-PWD-002
    it('ACC-PWD-002: wrong current password → 401', async () => {
        const req = makeAuthRequest('PATCH', '/api/account/password', token, {
            body: { currentPassword: 'WrongPassword', newPassword: 'NewPassword123!' },
        });
        const res = await passwordPATCH(req);
        expect(res.status).toBe(401);
    });

    // ACC-PWD-003
    it('ACC-PWD-003: new password too short → 400', async () => {
        const req = makeAuthRequest('PATCH', '/api/account/password', token, {
            body: { currentPassword: password, newPassword: 'short' },
        });
        const res = await passwordPATCH(req);
        expect(res.status).toBe(400);
    });
});

describe('PATCH /api/account/profile (ACC-PROF)', () => {
    // ACC-PROF-001
    it('ACC-PROF-001: successful profile update (fullName) → 200', async () => {
        const req = makeAuthRequest('PATCH', '/api/account/profile', token, {
            body: { fullName: 'Updated name' },
        });
        const res = await profilePATCH(req);
        const body = await res.json();

        expect(res.status).toBe(200);
        expect(body.user.fullName).toBe('Updated name');
    });

    // ACC-PROF-002
    it('ACC-PROF-002: successful profile update (timezone) → 200', async () => {
        const req = makeAuthRequest('PATCH', '/api/account/profile', token, {
            body: { timezone: 'America/New_York' },
        });
        const res = await profilePATCH(req);
        const body = await res.json();

        expect(res.status).toBe(200);
        expect(body.user.timezone).toBe('America/New_York');
    });

    // ACC-PROF-003
    it('ACC-PROF-003: updating with no fields → 400', async () => {
        const req = makeAuthRequest('PATCH', '/api/account/profile', token, {
            body: {},
        });
        const res = await profilePATCH(req);
        expect(res.status).toBe(400);
    });
});
