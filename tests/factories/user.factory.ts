import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db/client';
import {
    users,
    userPreferences,
    pomodoroSettings,
    notificationSettings,
    extensionMetadata,
} from '@/lib/db/schema';

export interface CreateUserOptions {
    email?: string;
    password?: string;
    fullName?: string;
    deletedAt?: Date | null;
}

export interface TestUser {
    user: {
        id: string;
        email: string;
        fullName: string | null;
        avatarUrl: string | null;
        timezone: string | null;
        emailVerified: Date | null;
        createdAt: Date;
        updatedAt: Date;
    };
    rawPassword: string;
}

let _userCounter = 0;

export async function createTestUser(opts: CreateUserOptions = {}): Promise<TestUser> {
    _userCounter++;
    const email = opts.email ?? `testuser-${_userCounter}-${Date.now()}@example.com`;
    const rawPassword = opts.password ?? 'Password123!';
    const passwordHash = await bcrypt.hash(rawPassword, 4); // low rounds for speed

    const [user] = await db
        .insert(users)
        .values({
            email: email.toLowerCase(),
            passwordHash,
            fullName: opts.fullName ?? 'Test User',
            deletedAt: opts.deletedAt ?? null,
        })
        .returning({
            id: users.id,
            email: users.email,
            fullName: users.fullName,
            avatarUrl: users.avatarUrl,
            timezone: users.timezone,
            emailVerified: users.emailVerified,
            createdAt: users.createdAt,
            updatedAt: users.updatedAt,
        });

    await db.insert(userPreferences).values({ userId: user.id });
    await db.insert(pomodoroSettings).values({ userId: user.id });
    await db.insert(notificationSettings).values({ userId: user.id });
    await db.insert(extensionMetadata).values({ userId: user.id });

    return { user, rawPassword };
}

export async function deleteTestUser(userId: string) {
    await db.delete(users).where(eq(users.id, userId));
}
