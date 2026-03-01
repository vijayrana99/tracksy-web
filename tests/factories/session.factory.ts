import { db } from '@/lib/db/client';
import { pomodoroSessions } from '@/lib/db/schema';

export async function createTestPomodoroSession(
    userId: string,
    overrides: Partial<{
        startedAt: Date;
        cyclesTarget: number;
        workSeconds: number;
        restSeconds: number;
        status: string;
        cyclesCompleted: number;
        endedAt: Date;
    }> = {}
) {
    const [session] = await db
        .insert(pomodoroSessions)
        .values({
            userId,
            startedAt: overrides.startedAt ?? new Date(),
            endedAt: overrides.endedAt ?? null,
            cyclesTarget: overrides.cyclesTarget ?? 4,
            workSeconds: overrides.workSeconds ?? 1500,
            restSeconds: overrides.restSeconds ?? 300,
            status: overrides.status ?? 'in_progress',
            cyclesCompleted: overrides.cyclesCompleted ?? 0,
        })
        .returning();
    return session;
}
