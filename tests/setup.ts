import { afterEach, vi } from 'vitest';

// Set test env vars before any module is loaded
process.env.JWT_SECRET ??= 'test-secret-key-32-chars-minimum!';
process.env.DATABASE_URL ??= 'postgresql://postgres:postgres@localhost:5432/tracksy_test';
process.env.FEATURE_REGISTRATION ??= 'true';
process.env.FEATURE_GOOGLE_AUTH ??= 'true';
process.env.FEATURE_EMAIL_VERIFICATION ??= 'false';
process.env.FEATURE_SITE_CATEGORIES ??= 'true';
process.env.FEATURE_POMODORO_SESSIONS ??= 'true';
process.env.FEATURE_DATA_EXPORT ??= 'true';
process.env.FEATURE_GOALS ??= 'true';
process.env.FEATURE_AI_SUGGESTIONS ??= 'true';
process.env.FEATURE_FOCUS_BLOCKS ??= 'true';
process.env.FEATURE_SESSION_INTENTS ??= 'true';
process.env.FEATURE_CALENDAR_SYNC ??= 'true';
process.env.FEATURE_WELLBEING ??= 'true';
process.env.FEATURE_PAGE_LEVEL_TRACKING ??= 'true';
process.env.CALENDAR_ENCRYPTION_KEY ??= '0000000000000000000000000000000000000000000000000000000000000000';
process.env.RATE_LIMIT_AUTH_PER_MINUTE ??= '10';
process.env.RATE_LIMIT_SYNC_PER_MINUTE ??= '20';

afterEach(() => {
    vi.restoreAllMocks();
});
