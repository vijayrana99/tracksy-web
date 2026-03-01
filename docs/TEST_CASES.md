# Comprehensive Test Cases - Tracksy Web Application

**Version:** 2.0  
**Date:** 2026-03-01  
**Framework:** Next.js 15 + Drizzle ORM + PostgreSQL  
**Test Strategy:** Unit / Integration / E2E / Security / Performance

---

## Table of Contents

1. [Test Infrastructure Setup](#test-infrastructure-setup)
2. [Validator Unit Tests](#validator-unit-tests)
3. [Middleware Unit Tests](#middleware-unit-tests)
4. [Authentication API Routes](#authentication-api-routes)
5. [Account API Routes](#account-api-routes)
6. [Pomodoro API Routes](#pomodoro-api-routes)
7. [Categories API Routes](#categories-api-routes)
8. [Stats API Routes](#stats-api-routes)
9. [Settings API Routes](#settings-api-routes)
10. [Sync API Routes](#sync-api-routes)
11. [Security Test Scenarios](#security-test-scenarios)
12. [Performance Test Scenarios](#performance-test-scenarios)
13. [Web Page Tests](#web-page-tests)
14. [E2E Playwright Tests](#e2e-playwright-tests)
15. [Database & Schema Tests](#database--schema-tests)
16. [CI/CD Integration](#cicd-integration)

---

## Test Infrastructure Setup

### Recommended Tooling

| Category | Tool | Purpose |
|----------|------|---------| 
| Unit Testing | Vitest | Fast unit tests, ESM-native, works with Bun |
| API Integration | Supertest | Test Next.js API routes |
| E2E Testing | Playwright | Full browser flows |
| Load Testing | k6 | Performance/load tests |
| Security | Custom + OWASP ZAP | Security scanning |
| Test Database | testcontainers | Isolated PostgreSQL per test run |
| Mocking | vi.mock / msw | Mock DB, external services |
| Coverage | v8 (via Vitest) | Code coverage reporting |

### Installation

```bash
bun add -d vitest @vitest/coverage-v8 supertest @types/supertest \
  playwright @playwright/test testcontainers msw
```

### Environment Variables for Tests

```bash
# .env.test
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/tracksy_test"
JWT_SECRET="test-secret-key-32-chars-minimum!"
NODE_ENV="test"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### Vitest Configuration

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: ['node_modules', '.next', 'tests/**'],
      thresholds: { lines: 80, functions: 80, branches: 75 },
    },
    pool: 'forks',
    poolOptions: { forks: { singleFork: true } }, // avoids DB connection conflicts
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, '.') },
  },
});
```

### Global Test Setup

```typescript
// tests/setup.ts
import { beforeAll, afterAll, beforeEach } from 'vitest';
import { db } from '@/lib/db';
import { sql } from 'drizzle-orm';

beforeAll(async () => {
  // Run migrations on test DB
  await db.execute(sql`SET client_min_messages TO WARNING`);
});

beforeEach(async () => {
  // Wrap each test in a transaction for isolation
  await db.execute(sql`BEGIN`);
});

afterEach(async () => {
  await db.execute(sql`ROLLBACK`);
});

afterAll(async () => {
  await db.execute(sql`SELECT 1`); // keep-alive ping, then close
});
```

### Test Factories

```typescript
// tests/factories/user.factory.ts
import { createId } from '@paralleldrive/cuid2';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { users, userPreferences, pomodoroSettings, notificationSettings } from '@/lib/db/schema';

export interface CreateUserOptions {
  email?: string;
  password?: string;
  fullName?: string;
  deletedAt?: Date | null;
}

export async function createTestUser(opts: CreateUserOptions = {}) {
  const id = createId();
  const email = opts.email ?? `test-${id}@example.com`;
  const rawPassword = opts.password ?? 'Password123!';
  const passwordHash = await bcrypt.hash(rawPassword, 10);

  const [user] = await db.insert(users).values({
    id,
    email,
    passwordHash,
    fullName: opts.fullName ?? 'Test User',
    deletedAt: opts.deletedAt ?? null,
  }).returning();

  await db.insert(userPreferences).values({ userId: id });
  await db.insert(pomodoroSettings).values({ userId: id });
  await db.insert(notificationSettings).values({ userId: id });

  return { user, rawPassword };
}

// tests/factories/token.factory.ts
import { SignJWT } from 'jose';

export async function createTestJWT(userId: string, expiresIn = '15m') {
  const secret = new TextEncoder().encode(process.env.JWT_SECRET!);
  return new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime(expiresIn)
    .sign(secret);
}

export function createExpiredJWT(userId: string) {
  return createTestJWT(userId, '-1s');
}

// tests/factories/session.factory.ts
import { pomodoroSessions } from '@/lib/db/schema';

export async function createTestPomodoroSession(userId: string, overrides = {}) {
  const [session] = await db.insert(pomodoroSessions).values({
    userId,
    startedAt: new Date(),
    cyclesTarget: 4,
    workSeconds: 1500,
    restSeconds: 300,
    status: 'in_progress',
    ...overrides,
  }).returning();
  return session;
}
```

### API Request Helper

```typescript
// tests/helpers/request.ts
import { NextRequest } from 'next/server';

export function makeRequest(
  method: string,
  url: string,
  options: { body?: unknown; headers?: Record<string, string> } = {}
): NextRequest {
  const fullUrl = `http://localhost:3000${url}`;
  return new NextRequest(fullUrl, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
}

export function makeAuthRequest(
  method: string,
  url: string,
  token: string,
  options: { body?: unknown; headers?: Record<string, string> } = {}
) {
  return makeRequest(method, url, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, ...options.headers },
  });
}
```

---

## Validator Unit Tests

These tests target `lib/validators/index.ts` directly — no HTTP, no DB.

### domainSchema

| Test ID | Description | Input | Expected |
|---------|-------------|-------|----------|
| VAL-DOM-001 | Valid simple domain | `"google.com"` | passes |
| VAL-DOM-002 | Valid subdomain | `"mail.google.com"` | passes |
| VAL-DOM-003 | Empty string | `""` | fails – Domain is required |
| VAL-DOM-004 | Only whitespace | `"   "` | fails – Invalid domain format |
| VAL-DOM-005 | Domain too long (254 chars) | `"a".repeat(254)` | fails – Domain too long |
| VAL-DOM-006 | Special chars | `"bad!domain.com"` | fails – Invalid domain format |
| VAL-DOM-007 | Starts with hyphen | `"-bad.com"` | fails – Invalid domain format |
| VAL-DOM-008 | IP address | `"192.168.1.1"` | passes (treated as hostname) |
| VAL-DOM-009 | Unicode/IDN | `"例え.com"` | fails – Invalid domain format |
| VAL-DOM-010 | Uppercase letters | `"Google.COM"` | fails – Invalid domain format |

```typescript
// tests/unit/validators/domain.test.ts
import { describe, it, expect } from 'vitest';
import { domainSchema } from '@/lib/validators';

describe('domainSchema', () => {
  it('accepts a valid domain', () => {
    expect(domainSchema.safeParse('google.com').success).toBe(true);
  });

  it('accepts valid subdomain', () => {
    expect(domainSchema.safeParse('mail.google.com').success).toBe(true);
  });

  it('rejects empty string', () => {
    const result = domainSchema.safeParse('');
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toMatch(/required/i);
  });

  it('rejects domain exceeding 253 chars', () => {
    const result = domainSchema.safeParse('a'.repeat(254));
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toMatch(/too long/i);
  });

  it('rejects special characters', () => {
    expect(domainSchema.safeParse('bad!domain.com').success).toBe(false);
  });

  it('rejects uppercase letters', () => {
    expect(domainSchema.safeParse('Google.COM').success).toBe(false);
  });
});
```

### auth validators

| Test ID | Description | Input | Expected |
|---------|-------------|-------|----------|
| VAL-AUTH-001 | Valid register payload | `{email, password: 8chars, fullName}` | passes |
| VAL-AUTH-002 | Register – password 7 chars | `{email, password: "1234567"}` | fails |
| VAL-AUTH-003 | Register – invalid email | `{email: "notanemail", password: "pass1234"}` | fails |
| VAL-AUTH-004 | Register – fullName optional | `{email, password}` | passes |
| VAL-AUTH-005 | Login – empty password allowed by schema | `{email, password: ""}` | passes (min not set on login) |
| VAL-AUTH-006 | Refresh – deviceId required | `{refreshToken: "tok"}` | fails (deviceId missing) |

```typescript
// tests/unit/validators/auth.test.ts
import { describe, it, expect } from 'vitest';
import { auth } from '@/lib/validators';

describe('auth.register', () => {
  const valid = { email: 'user@example.com', password: 'password123' };

  it('accepts valid payload', () => {
    expect(auth.register.safeParse(valid).success).toBe(true);
  });

  it('rejects password shorter than 8 chars', () => {
    const result = auth.register.safeParse({ ...valid, password: '1234567' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid email', () => {
    const result = auth.register.safeParse({ ...valid, email: 'notanemail' });
    expect(result.success).toBe(false);
  });

  it('allows optional fullName to be omitted', () => {
    expect(auth.register.safeParse(valid).success).toBe(true);
  });

  it('accepts unicode fullName', () => {
    expect(auth.register.safeParse({ ...valid, fullName: 'José García' }).success).toBe(true);
  });
});

describe('auth.refresh', () => {
  it('rejects payload missing deviceId', () => {
    const result = auth.refresh.safeParse({ refreshToken: 'some-token' });
    expect(result.success).toBe(false);
  });

  it('accepts valid refresh payload', () => {
    const result = auth.refresh.safeParse({ refreshToken: 'tok', deviceId: 'dev-1' });
    expect(result.success).toBe(true);
  });
});
```

### pomodoro validators

| Test ID | Description | Input | Expected |
|---------|-------------|-------|----------|
| VAL-POMO-001 | Valid session create | `{startedAt: ISO string}` | passes (defaults applied) |
| VAL-POMO-002 | cyclesTarget = 0 | `{startedAt, cyclesTarget: 0}` | fails – min 1 |
| VAL-POMO-003 | workSeconds non-integer | `{startedAt, workSeconds: 1.5}` | fails |
| VAL-POMO-004 | startedAt bad format | `{startedAt: "notadate"}` | transforms to Invalid Date |
| VAL-POMO-005 | patch – valid status | `{status: "completed"}` | passes |
| VAL-POMO-006 | patch – invalid status | `{status: "paused"}` | fails |
| VAL-POMO-007 | patch – negative cyclesCompleted | `{cyclesCompleted: -1}` | fails – min 0 |

```typescript
// tests/unit/validators/pomodoro.test.ts
import { describe, it, expect } from 'vitest';
import { pomodoro } from '@/lib/validators';

describe('pomodoro.sessions.post', () => {
  it('applies defaults for cyclesTarget, workSeconds, restSeconds', () => {
    const result = pomodoro.sessions.post.safeParse({ startedAt: '2024-01-01T09:00:00Z' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.cyclesTarget).toBe(4);
      expect(result.data.workSeconds).toBe(1500);
      expect(result.data.restSeconds).toBe(300);
    }
  });

  it('rejects cyclesTarget = 0', () => {
    const result = pomodoro.sessions.post.safeParse({
      startedAt: '2024-01-01T09:00:00Z',
      cyclesTarget: 0,
    });
    expect(result.success).toBe(false);
  });

  it('rejects non-integer workSeconds', () => {
    const result = pomodoro.sessions.post.safeParse({
      startedAt: '2024-01-01T09:00:00Z',
      workSeconds: 1500.5,
    });
    expect(result.success).toBe(false);
  });
});

describe('pomodoro.sessions.patch', () => {
  it('rejects invalid status string', () => {
    expect(pomodoro.sessions.patch.safeParse({ status: 'paused' }).success).toBe(false);
  });

  it('accepts "cancelled" status', () => {
    expect(pomodoro.sessions.patch.safeParse({ status: 'cancelled' }).success).toBe(true);
  });

  it('rejects negative cyclesCompleted', () => {
    expect(pomodoro.sessions.patch.safeParse({ cyclesCompleted: -1 }).success).toBe(false);
  });
});
```

### stats validators

| Test ID | Description | Input | Expected |
|---------|-------------|-------|----------|
| VAL-STATS-001 | sites – page coerced from string | `{page: "2"}` | passes, page=2 |
| VAL-STATS-002 | sites – limit > 100 | `{limit: 101}` | fails |
| VAL-STATS-003 | sites – invalid sort | `{sort: "invalid"}` | fails |
| VAL-STATS-004 | export – unsupported format | `{from, to, format: "xml"}` | fails |
| VAL-STATS-005 | export – valid json format | `{from, to, format: "json"}` | passes |
| VAL-STATS-006 | compare – all 4 dates required | missing prevFrom | fails |

```typescript
// tests/unit/validators/stats.test.ts
import { describe, it, expect } from 'vitest';
import { stats } from '@/lib/validators';

describe('stats.sites', () => {
  it('coerces string page to number', () => {
    const result = stats.sites.safeParse({ page: '2' });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.page).toBe(2);
  });

  it('rejects limit > 100', () => {
    expect(stats.sites.safeParse({ limit: 101 }).success).toBe(false);
  });

  it('rejects invalid sort value', () => {
    expect(stats.sites.safeParse({ sort: 'alpha' }).success).toBe(false);
  });

  it('applies default page=1 and limit=20', () => {
    const result = stats.sites.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(1);
      expect(result.data.limit).toBe(20);
    }
  });
});

describe('stats.export', () => {
  const base = { from: '2024-01-01', to: '2024-01-31' };

  it('accepts json format', () => {
    expect(stats.export.safeParse({ ...base, format: 'json' }).success).toBe(true);
  });

  it('rejects xml format', () => {
    expect(stats.export.safeParse({ ...base, format: 'xml' }).success).toBe(false);
  });
});
```

---

## Middleware Unit Tests

### requireAuth middleware

| Test ID | Description | Setup | Expected |
|---------|-------------|-------|----------|
| MW-AUTH-001 | Valid Bearer token in Authorization header | Valid JWT | Calls handler, req.userId set |
| MW-AUTH-002 | Valid token in access_token cookie | Cookie JWT | Calls handler, req.userId set |
| MW-AUTH-003 | No Authorization header, no cookie | None | 401 – Missing authorization |
| MW-AUTH-004 | Malformed Authorization header – no "Bearer" | `"Token abc"` | 401 – Invalid token format |
| MW-AUTH-005 | Expired JWT | `expiresIn: "-1s"` | 401 – Invalid or expired token |
| MW-AUTH-006 | JWT signed with wrong secret | Wrong key | 401 – Invalid or expired token |
| MW-AUTH-007 | JWT with alg:none | Forged token | 401 – rejected |
| MW-AUTH-008 | Empty Bearer value | `"Bearer "` | 401 – Invalid token format |

```typescript
// tests/unit/middleware/requireAuth.test.ts
import { describe, it, expect, vi } from 'vitest';
import { requireAuth } from '@/lib/auth/middleware'; // adjust to actual export path
import { makeRequest, makeAuthRequest } from '../../helpers/request';
import { createTestJWT, createExpiredJWT } from '../../factories/token.factory';

describe('requireAuth', () => {
  const userId = 'user_abc123';

  it('allows request with valid Bearer token', async () => {
    const token = await createTestJWT(userId);
    const handler = vi.fn().mockResolvedValue(new Response('OK', { status: 200 }));
    const req = makeAuthRequest('GET', '/api/test', token);
    await requireAuth(req, handler);
    expect(handler).toHaveBeenCalledOnce();
  });

  it('returns 401 when no Authorization header', async () => {
    const handler = vi.fn();
    const req = makeRequest('GET', '/api/test');
    const res = await requireAuth(req, handler);
    expect(res.status).toBe(401);
    expect(handler).not.toHaveBeenCalled();
  });

  it('returns 401 for expired token', async () => {
    const token = await createExpiredJWT(userId);
    const handler = vi.fn();
    const req = makeAuthRequest('GET', '/api/test', token);
    const res = await requireAuth(req, handler);
    expect(res.status).toBe(401);
  });

  it('returns 401 for malformed Authorization header', async () => {
    const handler = vi.fn();
    const req = makeRequest('GET', '/api/test', {
      headers: { Authorization: 'InvalidFormat tokenvalue' },
    });
    const res = await requireAuth(req, handler);
    expect(res.status).toBe(401);
  });

  it('returns 401 for JWT signed with wrong secret', async () => {
    const fakeToken = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJmYWtlIn0.invalidsig';
    const handler = vi.fn();
    const req = makeAuthRequest('GET', '/api/test', fakeToken);
    const res = await requireAuth(req, handler);
    expect(res.status).toBe(401);
  });
});
```

### Rate Limiting middleware

| Test ID | Description | Setup | Expected |
|---------|-------------|-------|----------|
| MW-RATE-001 | First request under limit | 1 request | passes through |
| MW-RATE-002 | Requests within limit | 10 requests | all pass |
| MW-RATE-003 | Exceeds limit | 11th request (auth limit) | 429 + Retry-After header |
| MW-RATE-004 | Sync limit (21 req) | 21st request | 429 |
| MW-RATE-005 | Different IP – separate buckets | 2 IPs × 10 requests | all pass |
| MW-RATE-006 | Limit resets after window | Wait > 1 min | passes again |
| MW-RATE-007 | Retry-After header present | After 429 | `Retry-After` header in response |

```typescript
// tests/unit/middleware/rateLimit.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { authRateLimit } from '@/lib/rate-limit';
import { makeRequest } from '../../helpers/request';

describe('authRateLimit', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('allows requests under the limit', async () => {
    const handler = vi.fn().mockResolvedValue(new Response('OK', { status: 200 }));
    for (let i = 0; i < 10; i++) {
      const req = makeRequest('POST', '/api/auth/login', {
        headers: { 'x-forwarded-for': '1.1.1.1' },
      });
      const res = await authRateLimit(req, handler);
      expect(res.status).toBe(200);
    }
  });

  it('blocks the 11th request with 429', async () => {
    const handler = vi.fn().mockResolvedValue(new Response('OK', { status: 200 }));
    for (let i = 0; i < 10; i++) {
      const req = makeRequest('POST', '/api/auth/login', {
        headers: { 'x-forwarded-for': '2.2.2.2' },
      });
      await authRateLimit(req, handler);
    }
    const req11 = makeRequest('POST', '/api/auth/login', {
      headers: { 'x-forwarded-for': '2.2.2.2' },
    });
    const res = await authRateLimit(req11, handler);
    expect(res.status).toBe(429);
    expect(res.headers.get('Retry-After')).not.toBeNull();
  });

  it('uses separate buckets per IP', async () => {
    const handler = vi.fn().mockResolvedValue(new Response('OK', { status: 200 }));
    for (const ip of ['3.3.3.3', '4.4.4.4']) {
      for (let i = 0; i < 10; i++) {
        const req = makeRequest('POST', '/api/auth/login', {
          headers: { 'x-forwarded-for': ip },
        });
        const res = await authRateLimit(req, handler);
        expect(res.status).toBe(200);
      }
    }
  });
});
```

---

## Authentication API Routes

### Route: POST /api/auth/register

**Purpose:** Register a new user account

**Middleware:** None (checks `config.features.registration`)

**Validation (Zod):**
```typescript
{
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().optional()
}
```

**Database Operations:**
- SELECT existing user by email
- INSERT user (transaction)
- INSERT userPreferences
- INSERT pomodoroSettings
- INSERT notificationSettings
- INSERT extensionMetadata
- INSERT emailVerifications (if verification enabled)
- INSERT refreshToken

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|-----------------|-------------|----------|
| AUTH-REG-001 | Successful registration with valid email and password | `{ "email": "user@example.com", "password": "password123", "fullName": "John Doe" }` | 201, user created, tokens set via cookies | 201 | Happy Path |
| AUTH-REG-002 | Registration with minimum password length | `{ "email": "user@example.com", "password": "12345678" }` | 201, user created | 201 | Boundary |
| AUTH-REG-003 | Registration without optional fullName | `{ "email": "user@example.com", "password": "password123" }` | 201, user created with null fullName | 201 | Happy Path |
| AUTH-REG-004 | Registration with very long fullName (255 chars) | `{ "email": "user@example.com", "password": "password123", "fullName": "A".repeat(255) }` | 201, user created | 201 | Boundary |
| AUTH-REG-005 | Duplicate email address | `{ "email": "existing@example.com", "password": "password123" }` | 409, "User already exists" | 409 | Validation |
| AUTH-REG-006 | Invalid email format - missing @ | `{ "email": "userexample.com", "password": "password123" }` | 400, validation error | 400 | Validation |
| AUTH-REG-007 | Invalid email format - missing TLD | `{ "email": "user@example", "password": "password123" }` | 400, validation error | 400 | Validation |
| AUTH-REG-008 | Invalid email format - spaces | `{ "email": "user @example.com", "password": "password123" }` | 400, validation error | 400 | Validation |
| AUTH-REG-009 | Password too short (7 chars) | `{ "email": "user@example.com", "password": "1234567" }` | 400, "min 8 characters" | 400 | Validation |
| AUTH-REG-010 | Empty payload | `{}` | 400, "email is required", "password is required" | 400 | Validation |
| AUTH-REG-011 | Missing email field | `{ "password": "password123" }` | 400, "email is required" | 400 | Validation |
| AUTH-REG-012 | Missing password field | `{ "email": "user@example.com" }` | 400, "password is required" | 400 | Validation |
| AUTH-REG-013 | SQL injection attempt in email | `{ "email": "' OR 1=1 --", "password": "password123" }` | 400, validation error | 400 | Security |
| AUTH-REG-014 | SQL injection attempt in password | `{ "email": "user@example.com", "password": "' OR '1'='1" }` | 400, validation error | 400 | Security |
| AUTH-REG-015 | XSS attempt in fullName | `{ "email": "user@example.com", "password": "password123", "fullName": "<script>alert(1)</script>" }` | 400 or sanitized | 400 | Security |
| AUTH-REG-016 | HTML tags in fullName | `{ "email": "user@example.com", "password": "password123", "fullName": "<b>John</b>" }` | 400 or sanitized | 400 | Security |
| AUTH-REG-017 | Maximum email length (254+ chars) | `{ "email": "a@${"a".repeat(250)}.com", "password": "password123" }` | 400, "too long" | 400 | Boundary |
| AUTH-REG-018 | Maximum password length (100 chars) | `{ "email": "user@example.com", "password": "a".repeat(100) }` | 201 or 400 depending on limit | 201/400 | Boundary |
| AUTH-REG-019 | Unicode characters in fullName | `{ "email": "user@example.com", "password": "password123", "fullName": "José García" }` | 201, user created | 201 | Happy Path |
| AUTH-REG-020 | Null email value | `{ "email": null, "password": "password123" }` | 400, validation error | 400 | Validation |
| AUTH-REG-021 | Null password value | `{ "email": "user@example.com", "password": null }` | 400, validation error | 400 | Validation |
| AUTH-REG-022 | Whitespace-only password | `{ "email": "user@example.com", "password": "   " }` | 400, validation error | 400 | Validation |
| AUTH-REG-023 | Whitespace in email (should be trimmed) | `{ "email": "  user@example.com  ", "password": "password123" }` | 400 or trimmed | 400 | Validation |
| AUTH-REG-024 | Registration disabled by feature flag | Feature flag off | 403, "Registration disabled" | 403 | Feature Flag |
| AUTH-REG-025 | Rate limit exceeded (10+ requests/min) | 11 rapid requests | 429, "Rate limit exceeded" | 429 | Rate Limit |
| AUTH-REG-026 | Case sensitivity - duplicate email different case | `{ "email": "USER@EXAMPLE.COM", "password": "password123" }` | 409 (should be case-insensitive) | 409 | Validation |
| AUTH-REG-027 | Concurrent registration attempts (same email) | Multiple simultaneous requests | Only one succeeds (race condition) | 201/409 | Concurrency |
| AUTH-REG-028 | Very long password (1000 chars) | `{ "email": "user@example.com", "password": "a".repeat(1000) }` | 400 or accepts | 400 | Boundary |
| AUTH-REG-029 | Email with plus addressing | `{ "email": "user+tag@example.com", "password": "password123" }` | 201 (valid email format) | 201 | Happy Path |
| AUTH-REG-030 | Email with dots in local part | `{ "email": "first.last@example.com", "password": "password123" }` | 201 | 201 | Happy Path |

---

### Route: POST /api/auth/login

**Purpose:** Authenticate user and obtain tokens

**Middleware:** `authRateLimit` (rate limiting)

**Validation (Zod):**
```typescript
{
  email: z.string().email(),
  password: z.string()
}
```

**Database Operations:**
- SELECT user by email
- INSERT refresh token

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| AUTH-LOGIN-001 | Successful login with valid credentials | `{ "email": "user@example.com", "password": "password123" }` | 200, access_token and refresh_token cookies set | 200 | Happy Path |
| AUTH-LOGIN-002 | Invalid email (user doesn't exist) | `{ "email": "nonexistent@example.com", "password": "password123" }` | 401, "Invalid credentials" | 401 | Validation |
| AUTH-LOGIN-003 | Valid email, wrong password | `{ "email": "user@example.com", "password": "wrongpassword" }` | 401, "Invalid credentials" | 401 | Validation |
| AUTH-LOGIN-004 | Empty payload | `{}` | 400, validation errors | 400 | Validation |
| AUTH-LOGIN-005 | Missing email field | `{ "password": "password123" }` | 400, "email is required" | 400 | Validation |
| AUTH-LOGIN-006 | Missing password field | `{ "email": "user@example.com" }` | 400, "password is required" | 400 | Validation |
| AUTH-LOGIN-007 | Invalid email format | `{ "email": "notanemail", "password": "password123" }` | 400, validation error | 400 | Validation |
| AUTH-LOGIN-008 | SQL injection in email field | `{ "email": "' OR 1=1 --", "password": "anything" }` | 400, validation error | 400 | Security |
| AUTH-LOGIN-009 | SQL injection in password field | `{ "email": "user@example.com", "password": "' OR '1'='1" }` | 400 or 401 | 400/401 | Security |
| AUTH-LOGIN-010 | Rate limit exceeded | 11+ rapid requests | 429, "Rate limit exceeded" | 429 | Rate Limit |
| AUTH-LOGIN-011 | Account already deleted (soft deleted) | `{ "email": "deleted@example.com", "password": "password123" }` | 401, "Invalid credentials" | 401 | Edge Case |
| AUTH-LOGIN-012 | Empty string email | `{ "email": "", "password": "password123" }` | 400, validation error | 400 | Validation |
| AUTH-LOGIN-013 | Empty string password | `{ "email": "user@example.com", "password": "" }` | 400, validation error | 400 | Validation |
| AUTH-LOGIN-014 | Null values | `{ "email": null, "password": null }` | 400, validation error | 400 | Validation |
| AUTH-LOGIN-015 | Case sensitivity in email | `{ "email": "USER@EXAMPLE.COM", "password": "password123" }` | Should find user (case-insensitive) | 200/401 | Edge Case |
| AUTH-LOGIN-016 | Multiple failed attempts (5+) | 5 failed logins | Account lockout or rate limit | 429 | Security |
| AUTH-LOGIN-017 | Very long email (500 chars) | `{ "email": "a@${"a".repeat(500)}.com", "password": "password123" }` | 400, too long | 400 | Boundary |
| AUTH-LOGIN-018 | Special characters in password | `{ "email": "user@example.com", "password": "p@$$w0rd!#$%^&*()" }` | 200, login success | 200 | Happy Path |

---

### Route: POST /api/auth/logout

**Purpose:** Revoke refresh token and clear auth cookies

**Middleware:** `requireAuth`

**Validation (Zod):**
```typescript
{
  refreshToken: z.string()
}
```

**Database Operations:**
- UPDATE refreshTokens (revoke)

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| AUTH-LOGOUT-001 | Successful logout with valid token | Valid auth header + `{ "refreshToken": "valid-token" }` | 200, cookies cleared, token revoked | 200 | Happy Path |
| AUTH-LOGOUT-002 | No authorization header | No auth header | 401, "Missing authorization header" | 401 | Auth |
| AUTH-LOGOUT-003 | Invalid/expired access token | `{ "authorization": "Bearer invalid" }` | 401, "Invalid or expired token" | 401 | Auth |
| AUTH-LOGOUT-004 | Missing refresh token in body | Valid auth + `{}` | 400, "refreshToken is required" | 400 | Validation |
| AUTH-LOGOUT-005 | Invalid refresh token format | Valid auth + `{ "refreshToken": "" }` | 400, validation error | 400 | Validation |
| AUTH-LOGOUT-006 | Refresh token already revoked | Valid auth + `{ "refreshToken": "already-revoked" }` | 200 (idempotent) | 200 | Edge Case |
| AUTH-LOGOUT-007 | Null refresh token | Valid auth + `{ "refreshToken": null }` | 400, validation error | 400 | Validation |

---

### Route: POST /api/auth/google

**Purpose:** Authenticate/register via Google OAuth

**Middleware:** None (checks `config.features.googleAuth`)

**Validation (Zod):**
```typescript
{
  idToken: z.string(),
  deviceId: z.string()
}
```

**Database Operations:**
- SELECT/INSERT oauthAccounts
- SELECT/INSERT users (transaction)
- INSERT default settings
- INSERT refreshToken

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| AUTH-GOOGLE-001 | Successful OAuth login with valid Google token | Valid Google idToken + deviceId | 201/200, tokens set | 201/200 | Happy Path |
| AUTH-GOOGLE-002 | Linking Google account to existing email account | idToken for existing user's Google account | 200, account linked | 200 | Happy Path |
| AUTH-GOOGLE-003 | Invalid/malformed idToken | `{ "idToken": "invalid.token.here", "deviceId": "device-123" }` | 401, verification failed | 401 | Validation |
| AUTH-GOOGLE-004 | Missing idToken | `{ "deviceId": "device-123" }` | 400, "idToken is required" | 400 | Validation |
| AUTH-GOOGLE-005 | Missing deviceId | `{ "idToken": "valid.token" }` | 400, "deviceId is required" | 400 | Validation |
| AUTH-GOOGLE-006 | Google Auth disabled by feature flag | Feature flag off | 403, "Google auth disabled" | 403 | Feature Flag |
| AUTH-GOOGLE-007 | Expired Google token | Expired idToken | 401, "Token expired" | 401 | Validation |
| AUTH-GOOGLE-008 | Token from different Google project | idToken with wrong audience | 401, "Invalid audience" | 401 | Security |
| AUTH-GOOGLE-009 | Null values | `{ "idToken": null, "deviceId": null }` | 400, validation error | 400 | Validation |
| AUTH-GOOGLE-010 | Empty strings | `{ "idToken": "", "deviceId": "" }` | 400, validation error | 400 | Validation |

---

### Route: GET /api/auth/me

**Purpose:** Get current authenticated user profile

**Middleware:** `requireAuth`

**Validation:** None

**Database Operations:**
- SELECT user by userId

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| AUTH-ME-001 | Get current user with valid token | Valid auth header | 200, user object (id, email, fullName, etc.) | 200 | Happy Path |
| AUTH-ME-002 | No authorization header | None | 401, "Missing authorization header" | 401 | Auth |
| AUTH-ME-003 | Invalid token | `{ "authorization": "Bearer invalid" }` | 401, "Invalid or expired token" | 401 | Auth |
| AUTH-ME-004 | Expired access token | Expired JWT | 401, "Invalid or expired token" | 401 | Auth |
| AUTH-ME-005 | Token in cookie only (no header) | No header, access_token cookie | 200, works | 200 | Auth |
| AUTH-ME-006 | Malformed authorization header | `{ "authorization": "InvalidFormat" }` | 401, "Invalid token format" | 401 | Auth |
| AUTH-ME-007 | User soft-deleted after token issued | User deleted but token valid | 401, user not found | 401 | Edge Case |

---

### Route: POST /api/auth/refresh

**Purpose:** Refresh access token using refresh token

**Middleware:** None

**Validation (Zod):**
```typescript
{
  refreshToken: z.string(),
  deviceId: z.string().optional()
}
```

**Database Operations:**
- SELECT refreshToken (verify)
- UPDATE refreshToken (revoke old)
- INSERT new refreshToken
- SELECT user

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| AUTH-REFRESH-001 | Successful token refresh | Valid refreshToken | 200, new access_token and refresh_token | 200 | Happy Path |
| AUTH-REFRESH-002 | Invalid refresh token | `{ "refreshToken": "invalid" }` | 401, "Invalid refresh token" | 401 | Validation |
| AUTH-REFRESH-003 | Expired refresh token | Expired token (>90 days) | 401, "Token expired" | 401 | Validation |
| AUTH-REFRESH-004 | Already used refresh token (token rotation) | Used token | 401, "Token already used" | 401 | Security |
| AUTH-REFRESH-005 | Missing refresh token | `{}` | 400, "refreshToken is required" | 400 | Validation |
| AUTH-REFRESH-006 | Null refresh token | `{ "refreshToken": null }` | 400, validation error | 400 | Validation |
| AUTH-REFRESH-007 | Device ID provided for tracking | Valid token + deviceId | 200, device tracked | 200 | Happy Path |
| AUTH-REFRESH-008 | User account deleted after token issued | Token valid, user deleted | 401, "User not found" | 401 | Edge Case |
| AUTH-REFRESH-009 | Concurrent refresh requests | Multiple simultaneous | Only one succeeds (race) | 200/401 | Concurrency |

---

## Account API Routes

### Route: DELETE /api/account

**Purpose:** Delete user account (soft delete)

**Middleware:** `requireAuth`

**Validation (Zod):**
```typescript
{
  password: z.string()
}
```

**Database Operations:**
- SELECT user (verify password)
- UPDATE refreshTokens (revoke all)
- UPDATE users (soft delete with deletedAt)

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| ACC-DEL-001 | Delete account with correct password | Valid auth + `{ "password": "correctpassword" }` | 204, account soft deleted | 204 | Happy Path |
| ACC-DEL-002 | Delete account with incorrect password | Valid auth + `{ "password": "wrongpassword" }` | 401, "Invalid password" | 401 | Validation |
| ACC-DEL-003 | No authorization header | None | 401, unauthorized | 401 | Auth |
| ACC-DEL-004 | Invalid token | Invalid auth header | 401, unauthorized | 401 | Auth |
| ACC-DEL-005 | Missing password field | Valid auth + `{}` | 400, "password is required" | 400 | Validation |
| ACC-DEL-006 | Empty password string | Valid auth + `{ "password": "" }` | 400, validation error | 400 | Validation |
| ACC-DEL-007 | Null password | Valid auth + `{ "password": null }` | 400, validation error | 400 | Validation |
| ACC-DEL-008 | Account already deleted | Re-authenticate after delete | 401, "Invalid credentials" | 401 | Edge Case |
| ACC-DEL-009 | Concurrent delete requests | Multiple simultaneous deletes | Only first succeeds | 204/401 | Concurrency |
| ACC-DEL-010 | Verify all tokens revoked after deletion | Delete account | All refresh tokens should be revoked | 204 | Data Integrity |

---

### Route: PATCH /api/account/password

**Purpose:** Change user password

**Middleware:** `requireAuth`

**Validation (Zod):**
```typescript
{
  currentPassword: z.string(),
  newPassword: z.string().min(8)
}
```

**Database Operations:**
- SELECT user (verify current password)
- UPDATE user (set new password hash)

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| ACC-PWD-001 | Change password successfully | Valid auth + `{ "currentPassword": "old123", "newPassword": "new123456" }` | 200, password changed | 200 | Happy Path |
| ACC-PWD-002 | Wrong current password | Valid auth + `{ "currentPassword": "wrong", "newPassword": "new123456" }` | 401, "Invalid current password" | 401 | Validation |
| ACC-PWD-003 | New password too short | Valid auth + `{ "currentPassword": "old123", "newPassword": "short" }` | 400, "min 8 characters" | 400 | Validation |
| ACC-PWD-004 | Same as current password | Valid auth + `{ "currentPassword": "old123", "newPassword": "old123" }` | 400 or 200 (depending on policy) | 400 | Validation |
| ACC-PWD-005 | Missing currentPassword | Valid auth + `{ "newPassword": "new123456" }` | 400, required field | 400 | Validation |
| ACC-PWD-006 | Missing newPassword | Valid auth + `{ "currentPassword": "old123" }` | 400, required field | 400 | Validation |
| ACC-PWD-007 | Empty strings | Valid auth + `{ "currentPassword": "", "newPassword": "" }` | 400, validation errors | 400 | Validation |
| ACC-PWD-008 | Null values | Valid auth + `{ "currentPassword": null, "newPassword": null }` | 400, validation errors | 400 | Validation |
| ACC-PWD-009 | New password same as email | `{ "currentPassword": "old123", "newPassword": "user@example.com" }` | 400 (weak password) | 400 | Validation |
| ACC-PWD-010 | SQL injection in currentPassword | `{ "currentPassword": "' OR '1'='1", "newPassword": "new123456" }` | 400/401 | 400 | Security |
| ACC-PWD-011 | Very long new password (1000 chars) | `{ "currentPassword": "old123", "newPassword": "a".repeat(1000) }` | 400 or accepts | 400 | Boundary |

---

### Route: PATCH /api/account/profile

**Purpose:** Update user profile (fullName, avatarUrl, timezone)

**Middleware:** `requireAuth`

**Validation (Zod):**
```typescript
{
  fullName: z.string().optional(),
  avatarUrl: z.string().url().optional(),
  timezone: z.string().optional()
}
```

**Database Operations:**
- UPDATE users
- SELECT updated user

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| ACC-PROF-001 | Update fullName successfully | Valid auth + `{ "fullName": "John Doe" }` | 200, updated user | 200 | Happy Path |
| ACC-PROF-002 | Update avatarUrl with valid URL | Valid auth + `{ "avatarUrl": "https://example.com/avatar.jpg" }` | 200, updated | 200 | Happy Path |
| ACC-PROF-003 | Update timezone | Valid auth + `{ "timezone": "America/New_York" }` | 200, updated | 200 | Happy Path |
| ACC-PROF-004 | Update multiple fields at once | Valid auth + `{ "fullName": "John", "avatarUrl": "https://...", "timezone": "UTC" }` | 200, all updated | 200 | Happy Path |
| ACC-PROF-005 | Partial update (only fullName) | Valid auth + `{ "fullName": "Jane" }` | 200, other fields unchanged | 200 | Happy Path |
| ACC-PROF-006 | Empty payload | Valid auth + `{}` | 200, no changes | 200 | Edge Case |
| ACC-PROF-007 | Invalid avatarUrl (not a URL) | Valid auth + `{ "avatarUrl": "not-a-url" }` | 400, validation error | 400 | Validation |
| ACC-PROF-008 | Invalid URL format | Valid auth + `{ "avatarUrl": "htp://bad.com" }` | 400, validation error | 400 | Validation |
| ACC-PROF-009 | XSS in fullName | Valid auth + `{ "fullName": "<script>alert(1)</script>" }` | 400 or sanitized | 400 | Security |
| ACC-PROF-010 | Very long fullName (500 chars) | Valid auth + `{ "fullName": "a".repeat(500) }` | 400 or truncated | 400 | Boundary |
| ACC-PROF-011 | Invalid timezone | Valid auth + `{ "timezone": "Invalid/Zone" }` | 400, validation error | 400 | Validation |
| ACC-PROF-012 | Null values for optional fields | Valid auth + `{ "fullName": null }` | 400 or clears field | 400 | Validation |
| ACC-PROF-013 | No authorization header | None | 401, unauthorized | 401 | Auth |
| ACC-PROF-014 | Concurrent profile updates | Multiple simultaneous updates | Last write wins | 200 | Concurrency |

---

## Pomodoro API Routes

### Route: POST /api/pomodoro/sessions

**Purpose:** Create a new pomodoro session

**Middleware:** `requireAuth`, feature flag `config.features.pomodoroSessions`

**Validation (Zod):**
```typescript
{
  startedAt: z.string().transform(z.coerce.date()),
  cyclesTarget: z.number().int().min(1).default(4),
  workSeconds: z.number().int().min(1).default(1500),
  restSeconds: z.number().int().min(1).default(300)
}
```

**Database Operations:**
- INSERT pomodoroSession

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| POMO-CREATE-001 | Create session with required fields | Valid auth + `{ "startedAt": "2024-01-01T09:00:00Z" }` | 201, session created with defaults | 201 | Happy Path |
| POMO-CREATE-002 | Create session with all fields | Valid auth + `{ "startedAt": "2024-01-01T09:00:00Z", "cyclesTarget": 2, "workSeconds": 1200, "restSeconds": 600 }` | 201, custom values | 201 | Happy Path |
| POMO-CREATE-003 | Missing startedAt | Valid auth + `{}` | 400, "startedAt is required" | 400 | Validation |
| POMO-CREATE-004 | Invalid date format | Valid auth + `{ "startedAt": "not-a-date" }` | 400, validation error | 400 | Validation |
| POMO-CREATE-005 | cyclesTarget less than 1 | Valid auth + `{ "startedAt": "2024-01-01T09:00:00Z", "cyclesTarget": 0 }` | 400, "min 1" | 400 | Validation |
| POMO-CREATE-006 | workSeconds less than 1 | Valid auth + `{ "startedAt": "2024-01-01T09:00:00Z", "workSeconds": 0 }` | 400, "min 1" | 400 | Validation |
| POMO-CREATE-007 | restSeconds less than 1 | Valid auth + `{ "startedAt": "2024-01-01T09:00:00Z", "restSeconds": 0 }` | 400, "min 1" | 400 | Validation |
| POMO-CREATE-008 | Negative values | Valid auth + `{ "startedAt": "2024-01-01T09:00:00Z", "cyclesTarget": -1 }` | 400, validation error | 400 | Validation |
| POMO-CREATE-009 | Non-integer values | Valid auth + `{ "startedAt": "2024-01-01T09:00:00Z", "cyclesTarget": 1.5 }` | 400, validation error | 400 | Validation |
| POMO-CREATE-010 | Future startedAt date | Valid auth + `{ "startedAt": "2099-01-01T09:00:00Z" }` | 201 (future allowed) | 201 | Boundary |
| POMO-CREATE-011 | Very large values | Valid auth + `{ "startedAt": "2024-01-01T09:00:00Z", "cyclesTarget": 999999 }` | 201 or 400 | 201/400 | Boundary |
| POMO-CREATE-012 | Pomodoro feature disabled | Feature flag off | 403, "Pomodoro disabled" | 403 | Feature Flag |
| POMO-CREATE-013 | No authorization header | None | 401, unauthorized | 401 | Auth |
| POMO-CREATE-014 | Null values | Valid auth + `{ "startedAt": null }` | 400, validation error | 400 | Validation |

---

### Route: GET /api/pomodoro/sessions

**Purpose:** List pomodoro sessions within date range

**Middleware:** `requireAuth`, feature flag

**Validation:**
- Query params: `from` (required), `to` (required)

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| POMO-LIST-001 | List sessions with valid date range | Valid auth + `?from=2024-01-01&to=2024-01-31` | 200, array of sessions | 200 | Happy Path |
| POMO-LIST-002 | Empty date range (no sessions) | Valid auth + `?from=2025-01-01&to=2025-01-31` | 200, empty array | 200 | Edge Case |
| POMO-LIST-003 | Missing required 'from' param | Valid auth + `?to=2024-01-31` | 400, "from is required" | 400 | Validation |
| PODO-LIST-004 | Missing required 'to' param | Valid auth + `?from=2024-01-01` | 400, "to is required" | 400 | Validation |
| POMO-LIST-005 | Invalid date format | Valid auth + `?from=invalid&to=2024-01-31` | 400, validation error | 400 | Validation |
| POMO-LIST-006 | from > to (invalid range) | Valid auth + `?from=2024-01-31&to=2024-01-01` | 400 or 200 with empty | 400 | Validation |
| POMO-LIST-007 | Very large date range (1 year) | Valid auth + `?from=2023-01-01&to=2024-01-01` | 200, large dataset | 200 | Performance |
| POMO-LIST-008 | No authorization header | None | 401, unauthorized | 401 | Auth |

---

### Route: PATCH /api/pomodoro/sessions/[id]

**Purpose:** Update a pomodoro session

**Middleware:** `requireAuth`, feature flag

**Validation (Zod):**
```typescript
{
  endedAt: z.string().transform(z.coerce.date()).optional(),
  cyclesCompleted: z.number().int().min(0).optional(),
  status: z.enum(['completed', 'cancelled']).optional()
}
```

**Database Operations:**
- UPDATE pomodoroSession

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| POMO-UPDATE-001 | Complete a session | Valid auth + `{ "status": "completed", "cyclesCompleted": 4, "endedAt": "2024-01-01T10:00:00Z" }` | 200, updated session | 200 | Happy Path |
| POMO-UPDATE-002 | Cancel a session | Valid auth + `{ "status": "cancelled" }` | 200, cancelled | 200 | Happy Path |
| POMO-UPDATE-003 | Update cycles only | Valid auth + `{ "cyclesCompleted": 2 }` | 200, updated | 200 | Happy Path |
| POMO-UPDATE-004 | Update endedAt only | Valid auth + `{ "endedAt": "2024-01-01T10:00:00Z" }` | 200, updated | 200 | Happy Path |
| POMO-UPDATE-005 | Invalid session ID format | Valid auth + PATCH `/api/pomodoro/sessions/invalid-id` | 400, validation error | 400 | Validation |
| POMO-UPDATE-006 | Session not found | Valid auth + PATCH `/api/pomodoro/sessions/nonexistent` | 404, not found | 404 | Validation |
| POMO-UPDATE-007 | Update another user's session | Auth as user A + PATCH session of user B | 404, not found | 404 | Authorization |
| POMO-UPDATE-008 | Invalid status value | Valid auth + `{ "status": "invalid" }` | 400, validation error | 400 | Validation |
| POMO-UPDATE-009 | Negative cyclesCompleted | Valid auth + `{ "cyclesCompleted": -1 }` | 400, "min 0" | 400 | Validation |
| POMO-UPDATE-010 | Non-integer cyclesCompleted | Valid auth + `{ "cyclesCompleted": 1.5 }` | 400, validation error | 400 | Validation |
| POMO-UPDATE-011 | Empty payload | Valid auth + `{}` | 200, no changes | 200 | Edge Case |
| POMO-UPDATE-012 | Concurrent updates to same session | Multiple simultaneous updates | Last write wins | 200 | Concurrency |

---

## Categories API Routes

### Route: GET /api/categories

**Purpose:** List all site categories for user

**Middleware:** `requireAuth`, feature flag `config.features.siteCategories`

**Validation:** None

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| CAT-LIST-001 | List categories | Valid auth | 200, array of categories | 200 | Happy Path |
| CAT-LIST-002 | Empty categories list | Valid auth + no categories | 200, empty array | 200 | Edge Case |
| CAT-LIST-003 | No authorization header | None | 401, unauthorized | 401 | Auth |
| CAT-LIST-004 | Site categories feature disabled | Feature flag off | 403, disabled | 403 | Feature Flag |

---

### Route: PUT /api/categories/[domain]

**Purpose:** Set category for a domain

**Middleware:** `requireAuth`, feature flag

**Validation (Zod):**
```typescript
{
  category: z.string()
}
```

**Database Operations:**
- INSERT/UPDATE siteCategories (upsert)

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| CAT-SET-001 | Set category for domain | Valid auth + `{ "category": "social" }` | 200, category set | 200 | Happy Path |
| CAT-SET-002 | Update existing category | Valid auth + `{ "category": "work" }` | 200, updated | 200 | Happy Path |
| CAT-SET-003 | Category with spaces | Valid auth + `{ "category": "social media" }` | 200, valid | 200 | Happy Path |
| CAT-SET-004 | Empty category string | Valid auth + `{ "category": "" }` | 400, validation error | 400 | Validation |
| CAT-SET-005 | Null category | Valid auth + `{ "category": null }` | 400, validation error | 400 | Validation |
| CAT-SET-006 | Missing category field | Valid auth + `{}` | 400, required | 400 | Validation |
| CAT-SET-007 | Invalid domain format in URL | PUT `/api/categories/invalid-domain!` | 400, validation error | 400 | Validation |
| CAT-SET-008 | Unicode domain | PUT `/api/categories/例え.com` | 400 or 200 | 400 | Edge Case |
| CAT-SET-009 | Very long domain (253+ chars) | PUT `/api/categories/a.b` (253+ chars) | 400, too long | 400 | Boundary |
| CAT-SET-010 | SQL injection in category | Valid auth + `{ "category": "' OR 1=1 --" }` | 400, sanitized | 400 | Security |
| CAT-SET-011 | XSS in category | Valid auth + `{ "category": "<script>" }` | 400, sanitized | 400 | Security |

---

### Route: DELETE /api/categories/[domain]

**Purpose:** Remove category for a domain

**Middleware:** `requireAuth`, feature flag

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| CAT-DEL-001 | Delete category | Valid auth + DELETE `/api/categories/example.com` | 200, deleted | 200 | Happy Path |
| CAT-DEL-002 | Delete non-existent category | Valid auth + DELETE `/api/categories/notexist.com` | 200, idempotent | 200 | Edge Case |
| CAT-DEL-003 | Invalid domain format | DELETE `/api/categories/invalid!` | 400, validation error | 400 | Validation |
| CAT-DEL-004 | No authorization header | None | 401, unauthorized | 401 | Auth |

---

## Stats API Routes

### Route: GET /api/stats/summary

**Purpose:** Get aggregated statistics for date range

**Middleware:** `requireAuth`

**Validation:**
- Query params: `from` (required), `to` (required)

**Database Operations:**
- SELECT SUM(timeSeconds), SUM(visitCount), COUNT DISTINCT domain
- GROUP BY date
- GROUP BY domain (top sites)

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| STATS-SUM-001 | Get summary for valid date range | Valid auth + `?from=2024-01-01&to=2024-01-31` | 200, totalSeconds, totalVisits, uniqueSites, dailyTotals, topSites | 200 | Happy Path |
| STATS-SUM-002 | No data for range | Valid auth + `?from=2025-01-01&to=2025-01-31` | 200, zeros/nulls | 200 | Edge Case |
| STATS-SUM-003 | Missing from param | Valid auth +2024-01-31` | `?to= 400, required | 400 | Validation |
| STATS-SUM-004 | Missing to param | Valid auth + `?from=2024-01-01` | 400, required | 400 | Validation |
| STATS-SUM-005 | Invalid date format | Valid auth + `?from=invalid&to=2024-01-31` | 400, validation error | 400 | Validation |
| STATS-SUM-006 | from > to | Valid auth + `?from=2024-01-31&to=2024-01-01` | 400, invalid range | 400 | Validation |
| STATS-SUM-007 | Very large date range (2 years) | Valid auth + `?from=2022-01-01&to=2024-01-01` | 200, large dataset | 200 | Performance |
| STATS-SUM-008 | No authorization header | None | 401, unauthorized | 401 | Auth |
| STATS-SUM-009 | Future date range | Valid auth + `?from=2025-01-01&to=2025-12-31` | 200, empty | 200 | Edge Case |

---

### Route: GET /api/stats/sites

**Purpose:** Get paginated list of tracked sites

**Middleware:** `requireAuth`

**Validation:**
- Query params: `page` (default 1), `limit` (default 20, max 100), `sort` (time|visits|name), `q` (search)

**Database Operations:**
- SELECT trackedSites with pagination, sorting, search

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| STATS-SITES-001 | List sites with defaults | Valid auth | 200, paginated list (page 1, 20 items) | 200 | Happy Path |
| STATS-SITES-002 | Custom page and limit | Valid auth + `?page=2&limit=10` | 200, page 2 with 10 items | 200 | Happy Path |
| STATS-SITES-003 | Sort by visits | Valid auth + `?sort=visits` | 200, sorted by visit count | 200 | Happy Path |
| STATS-SITES-004 | Sort by name | Valid auth + `?sort=name` | 200, alphabetical | 200 | Happy Path |
| STATS-SITES-005 | Search sites | Valid auth + `?q=google` | 200, filtered results | 200 | Happy Path |
| STATS-SITES-006 | Maximum limit (100) | Valid auth + `?limit=100` | 200, 100 items max | 200 | Boundary |
| STATS-SITES-007 | Limit exceeds max | Valid auth + `?limit=101` | 400, "max 100" | 400 | Validation |
| STATS-SITES-008 | Page 0 (invalid) | Valid auth + `?page=0` | 400, "min 1" | 400 | Validation |
| STATS-SITES-009 | Negative page | Valid auth + `?page=-1` | 400, validation error | 400 | Validation |
| STATS-SITES-010 | Non-integer page/limit | Valid auth + `?page=abc` | 400 or coerced | 400 | Validation |
| STATS-SITES-011 | Invalid sort value | Valid auth + `?sort=invalid` | 400, validation error | 400 | Validation |
| STATS-SITES-012 | Empty search results | Valid auth + `?q=nonexistent123456` | 200, empty array | 200 | Edge Case |
| STATS-SITES-013 | No sites tracked yet | Valid auth + no data | 200, empty array | 200 | Edge Case |

---

### Route: GET /api/stats/domain/[domain]

**Purpose:** Get detailed stats for a specific domain

**Middleware:** `requireAuth`

**Validation:**
- Query params: `from`, `to` (optional)

**Database Operations:**
- SELECT trackedSites, siteCategories, dailyActivity, activityIntervals

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| STATS-DOMAIN-001 | Get stats for valid domain | Valid auth + GET `/api/stats/domain/example.com` | 200, lifetime stats, category, daily data | 200 | Happy Path |
| STATS-DOMAIN-002 | Domain with date range | Valid auth + `/api/stats/domain/example.com?from=2024-01-01&to=2024-01-31` | 200, filtered data | 200 | Happy Path |
| STATS-DOMAIN-003 | Domain not tracked | Valid auth + `/api/stats/domain/nottracked.com` | 200, empty/null | 200 | Edge Case |
| STATS-DOMAIN-004 | Invalid domain format | GET `/api/stats/domain/invalid!domain` | 400, validation error | 400 | Validation |
| STATS-DOMAIN-005 | No authorization header | None | 401, unauthorized | 401 | Auth |
| STATS-DOMAIN-006 | Access another user's domain data | User A auth + `/api/stats/domain/userb.com` | 404, not found | 404 | Authorization |
| STATS-DOMAIN-007 | Very long domain | GET `/api/stats/domain/a.b` (253+ chars) | 400, too long | 400 | Boundary |

---

### Route: GET /api/stats/heatmap

**Purpose:** Get hourly activity heatmap data

**Middleware:** `requireAuth`

**Validation:**
- Query params: `from` (required), `to` (required)

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| STATS-HEAT-001 | Get heatmap for valid range | Valid auth + `?from=2024-01-01&to=2024-01-31` | 200, array of {date, hour, totalSeconds, sessionCount} | 200 | Happy Path |
| STATS-HEAT-002 | No data | Valid auth + `?from=2025-01-01&to=2025-01-31` | 200, empty array | 200 | Edge Case |
| STATS-HEAT-003 | Missing required params | Valid auth + `?from=2024-01-01` | 400, required | 400 | Validation |
| STATS-HEAT-004 | Invalid date format | Valid auth + `?from=bad&to=bad` | 400, validation error | 400 | Validation |
| STATS-HEAT-005 | Large date range | Valid auth + `?from=2023-01-01&to=2024-12-31` | 200, large dataset | 200 | Performance |

---

### Route: GET /api/stats/compare

**Purpose:** Compare statistics between two time periods

**Middleware:** `requireAuth`

**Validation:**
- Query params: `from`, `to`, `prevFrom`, `prevTo` (all required)

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| STATS-COMP-001 | Compare two periods | Valid auth + `?from=2024-01-01&to=2024-01-31&prevFrom=2023-12-01&prevTo=2023-12-31` | 200, current vs previous with delta % | 200 | Happy Path |
| STATS-COMP-002 | Missing prevFrom | Valid auth + `?from=2024-01-01&to=2024-01-31&prevTo=2023-12-31` | 400, required | 400 | Validation |
| STATS-COMP-003 | Invalid date format | Valid auth + `?from=bad&to=bad&prevFrom=bad&prevTo=bad` | 400, validation error | 400 | Validation |
| STATS-COMP-004 | No data for one period | Valid auth + `?from=2024-01-01&to=2024-01-31&prevFrom=2023-01-01&prevTo=2023-01-31` | 200, current data, prev = 0 | 200 | Edge Case |

---

### Route: GET /api/stats/export

**Purpose:** Export statistics data in CSV or JSON format

**Middleware:** `requireAuth`, feature flag `config.features.dataExport`

**Validation:**
- Query params: `from`, `to`, `format` (csv|json)

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| STATS-EXP-001 | Export as JSON | Valid auth + `?from=2024-01-01&to=2024-01-31&format=json` | 200, JSON file | 200 | Happy Path |
| STATS-EXP-002 | Export as CSV | Valid auth + `?from=2024-01-01&to=2024-01-31&format=csv` | 200, CSV file | 200 | Happy Path |
| STATS-EXP-003 | Missing format (default) | Valid auth + `?from=2024-01-01&to=2024-01-31` | 400 or default to json | 400 | Validation |
| STATS-EXP-004 | Invalid format value | Valid auth + `?from=2024-01-01&to=2024-01-31&format=xml` | 400, validation error | 400 | Validation |
| STATS-EXP-005 | Data export feature disabled | Feature flag off | 403, disabled | 403 | Feature Flag |
| STATS-EXP-006 | Large dataset export | Valid auth + `?from=2020-01-01&to=2024-12-31&format=json` | 200, large file | 200 | Performance |
| STATS-EXP-007 | Missing required params | Valid auth + `?format=json` | 400, required | 400 | Validation |

---

### Route: GET /api/stats/devices

**Purpose:** List user's synced devices

**Middleware:** `requireAuth`

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| STATS-DEV-001 | List devices | Valid auth | 200, array of syncDevices | 200 | Happy Path |
| STATS-DEV-002 | No devices | Valid auth + no devices | 200, empty array | 200 | Edge Case |
| STATS-DEV-003 | No authorization header | None | 401, unauthorized | 401 | Auth |

---

### Route: DELETE /api/stats/devices/[deviceId]

**Purpose:** Remove a synced device

**Middleware:** `requireAuth`

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| STATS-DEV-DEL-001 | Delete own device | Valid auth + DELETE `/api/stats/devices/device-123` | 200, device removed | 200 | Happy Path |
| STATS-DEV-DEL-002 | Delete non-existent device | Valid auth + DELETE `/api/stats/devices/nonexistent` | 404, not found | 404 | Validation |
| STATS-DEV-DEL-003 | Delete another user's device | User A auth + DELETE `/api/stats/devices/userb-device` | 404, not found | 404 | Authorization |
| STATS-DEV-DEL-004 | No authorization header | None | 401, unauthorized | 401 | Auth |

---

### Route: DELETE /api/stats/data

**Purpose:** Delete all tracking data for user

**Middleware:** `requireAuth`

**Database Operations:**
- DELETE trackedSites, dailyActivity, activityIntervals, hourlyActivity, pomodoroSessions

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| STATS-DATA-DEL-001 | Delete all data | Valid auth + DELETE `/api/stats/data` | 204, all data deleted | 204 | Happy Path |
| STATS-DATA-DEL-002 | Delete when no data exists | Valid auth + DELETE (already empty) | 204, idempotent | 204 | Edge Case |
| STATS-DATA-DEL-003 | No authorization header | None | 401, unauthorized | 401 | Auth |
| STATS-DATA-DEL-004 | Verify data is gone after delete | Delete then query stats | 200, empty data | 204 | Data Integrity |
| STATS-DATA-DEL-005 | Concurrent delete requests | Multiple simultaneous deletes | First succeeds, others return 204 | 204 | Concurrency |

---

## Settings API Routes

### Route: GET /api/settings

**Purpose:** Get all user settings

**Middleware:** `requireAuth`

**Database Operations:**
- SELECT userPreferences, notificationSettings, blockedDomains, timeRestrictions, timeNotifications, blockDeferrals, pomodoroSettings

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| SET-GET-001 | Get all settings | Valid auth | 200, all settings objects | 200 | Happy Path |
| SET-GET-002 | New user (no settings) | Valid auth + fresh account | 200, default/null values | 200 | Edge Case |
| SET-GET-003 | No authorization header | None | 401, unauthorized | 401 | Auth |

---

### Route: PUT /api/settings/preferences

**Purpose:** Update user preferences

**Middleware:** `requireAuth`

**Validation (Zod):**
```typescript
{
  nightMode: z.boolean().optional(),
  viewTimeInBadge: z.boolean().optional(),
  inactivityIntervalS: z.number().int().optional(),
  dailyNotificationEnabled: z.boolean().optional(),
  dailyNotificationTimeMs: z.number().int().optional(),
  allowBlockDeferral: z.boolean().optional(),
  showChangelog: z.boolean().optional(),
  installDate: z.string().transform(z.coerce.date()).optional(),
  timezone: z.string().optional()
}
```

**Database Operations:**
- INSERT/UPDATE userPreferences (upsert)

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| SET-PREF-001 | Update night mode | Valid auth + `{ "nightMode": true }` | 200, updated | 200 | Happy Path |
| SET-PREF-002 | Update multiple preferences | Valid auth + `{ "nightMode": true, "timezone": "UTC", "inactivityIntervalS": 300 }` | 200, all updated | 200 | Happy Path |
| SET-PREF-003 | Empty payload | Valid auth + `{}` | 200, no changes | 200 | Edge Case |
| SET-PREF-004 | Invalid timezone | Valid auth + `{ "timezone": "Invalid/Zone" }` | 400, validation error | 400 | Validation |
| SET-PREF-005 | Invalid inactivity interval (negative) | Valid auth + `{ "inactivityIntervalS": -1 }` | 400, validation error | 400 | Validation |
| SET-PREF-006 | Invalid notification time (negative) | Valid auth + `{ "dailyNotificationTimeMs": -1 }` | 400, validation error | 400 | Validation |
| SET-PREF-007 | Null values for optional fields | Valid auth + `{ "nightMode": null }` | 400 or clears | 400 | Validation |
| SET-PREF-008 | Non-integer for interval | Valid auth + `{ "inactivityIntervalS": 100.5 }` | 400, validation error | 400 | Validation |
| SET-PREF-009 | No authorization header | None | 401, unauthorized | 401 | Auth |

---

### Route: PUT /api/settings/pomodoro

**Purpose:** Update pomodoro timer settings

**Middleware:** `requireAuth`

**Validation (Zod):**
```typescript
{
  isEnabled: z.boolean().optional(),
  workSeconds: z.number().int().optional(),
  restSeconds: z.number().int().optional(),
  frequency: z.number().int().optional(),
  soundAfterWork: z.boolean().optional(),
  soundAfterRest: z.boolean().optional(),
  soundAfterFinish: z.boolean().optional()
}
```

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| SET-POMO-001 | Enable and configure pomodoro | Valid auth + `{ "isEnabled": true, "workSeconds": 1500, "restSeconds": 300 }` | 200, updated | 200 | Happy Path |
| SET-POMO-002 | Update all pomodoro settings | Valid auth + full settings object | 200, all updated | 200 | Happy Path |
| SET-POMO-003 | Empty payload | Valid auth + `{}` | 200, no changes | 200 | Edge Case |
| SET-POMO-004 | Zero workSeconds | Valid auth + `{ "workSeconds": 0 }` | 400, "min 1" | 400 | Validation |
| SET-POMO-005 | Negative values | Valid auth + `{ "workSeconds": -100 }` | 400, validation error | 400 | Validation |
| SET-POMO-006 | Non-integer values | Valid auth + `{ "workSeconds": 1500.5 }` | 400, validation error | 400 | Validation |
| SET-POMO-007 | Very large values | Valid auth + `{ "workSeconds": 999999 }` | 201 or 400 | 201/400 | Boundary |

---

### Route: PUT /api/settings/blocked

**Purpose:** Replace all blocked domains

**Middleware:** `requireAuth`

**Validation (Zod):**
```typescript
{
  domains: z.array(domainSchema)
}
```

**Database Operations:**
- DELETE + INSERT blockedDomains

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| SET-BLOCK-001 | Block single domain | Valid auth + `{ "domains": ["facebook.com"] }` | 200, domain blocked | 200 | Happy Path |
| SET-BLOCK-002 | Block multiple domains | Valid auth + `{ "domains": ["facebook.com", "twitter.com", "instagram.com"] }` | 200, all blocked | 200 | Happy Path |
| SET-BLOCK-003 | Replace existing blocked list | Valid auth + new list | 200, replaced | 200 | Happy Path |
| SET-BLOCK-004 | Empty domains array (unblock all) | Valid auth + `{ "domains": [] }` | 200, all unblocked | 200 | Happy Path |
| SET-BLOCK-005 | Missing domains field | Valid auth + `{}` | 400, required | 400 | Validation |
| SET-BLOCK-006 | Null domains | Valid auth + `{ "domains": null }` | 400, validation error | 400 | Validation |
| SET-BLOCK-007 | Invalid domain format | Valid auth + `{ "domains": ["!invalid"] }` | 400, validation error | 400 | Validation |
| SET-BLOCK-008 | Duplicate domains | Valid auth + `{ "domains": ["a.com", "a.com"] }` | 400 or deduplicated | 400 | Validation |
| SET-BLOCK-009 | Very large array (1000 domains) | Valid auth + `{ "domains": ["d${i}.com" for i in 1000] }` | 200 or 400 | 200 | Boundary |
| SET-BLOCK-010 | SQL injection attempt | Valid auth + `{ "domains": ["'; DROP TABLE users--"] }` | 400, sanitized | 400 | Security |
| SET-BLOCK-011 | Concurrent updates | Multiple simultaneous updates | Last write wins | 200 | Concurrency |

---

### Route: PUT /api/settings/limits

**Purpose:** Set daily time limits per domain

**Middleware:** `requireAuth`

**Validation (Zod):**
```typescript
{
  restrictions: z.array({
    domain: domainSchema,
    limitSeconds: z.number().int()
  })
}
```

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| SET-LIMIT-001 | Set single limit | Valid auth + `{ "restrictions": [{ "domain": "youtube.com", "limitSeconds": 3600 }] }` | 200, limit set | 200 | Happy Path |
| SET-LIMIT-002 | Set multiple limits | Valid auth + multiple restrictions | 200, all set | 200 | Happy Path |
| SET-LIMIT-003 | Empty restrictions (remove all) | Valid auth + `{ "restrictions": [] }` | 200, all removed | 200 | Happy Path |
| SET-LIMIT-004 | Missing restrictions field | Valid auth + `{}` | 400, required | 400 | Validation |
| SET-LIMIT-005 | Negative limitSeconds | Valid auth + `{ "restrictions": [{ "domain": "a.com", "limitSeconds": -1 }] }` | 400, validation error | 400 | Validation |
| SET-LIMIT-006 | Zero limitSeconds | Valid auth + `{ "restrictions": [{ "domain": "a.com", "limitSeconds": 0 }] }` | 200 or 400 | 200/400 | Boundary |
| SET-LIMIT-007 | Very large limit (1 year in seconds) | Valid auth + `{ "restrictions": [{ "domain": "a.com", "limitSeconds": 31536000 }] }` | 200 | 200 | Boundary |
| SET-LIMIT-008 | Non-integer limit | Valid auth + `{ "restrictions": [{ "domain": "a.com", "limitSeconds": 100.5 }] }` | 400, validation error | 400 | Validation |
| SET-LIMIT-009 | Invalid domain in restriction | Valid auth + `{ "restrictions": [{ "domain": "!invalid", "limitSeconds": 100 }] }` | 400, validation error | 400 | Validation |
| SET-LIMIT-010 | Concurrent updates | Multiple simultaneous | Last write wins | 200 | Concurrency |

---

### Route: PUT /api/settings/notifications

**Purpose:** Set time notifications per domain

**Middleware:** `requireAuth`

**Validation (Zod):**
```typescript
{
  notifications: z.array({
    domain: domainSchema,
    thresholdSeconds: z.number().int(),
    customMessage: z.string().optional()
  }),
  globalMessage: z.string().optional()
}
```

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| SET-NOTIF-001 | Set notification threshold | Valid auth + `{ "notifications": [{ "domain": "youtube.com", "thresholdSeconds": 1800 }] }` | 200, notification set | 200 | Happy Path |
| SET-NOTIF-002 | Set multiple notifications | Valid auth + multiple notifications | 200, all set | 200 | Happy Path |
| SET-NOTIF-003 | Set with custom message | Valid auth + `{ "notifications": [{ "domain": "a.com", "thresholdSeconds": 100, "customMessage": "Take a break!" }] }` | 200 | 200 | Happy Path |
| SET-NOTIF-004 | Set global message | Valid auth + `{ "globalMessage": "Time limit reached!" }` | 200 | 200 | Happy Path |
| SET-NOTIF-005 | Empty notifications array | Valid auth + `{ "notifications": [] }` | 200, cleared | 200 | Happy Path |
| SET-NOTIF-006 | Missing thresholdSeconds | Valid auth + `{ "notifications": [{ "domain": "a.com" }] }` | 400, required | 400 | Validation |
| SET-NOTIF-007 | Negative threshold | Valid auth + `{ "notifications": [{ "domain": "a.com", "thresholdSeconds": -1 }] }` | 400, validation error | 400 | Validation |
| SET-NOTIF-008 | XSS in customMessage | Valid auth + `{ "notifications": [{ "domain": "a.com", "thresholdSeconds": 100, "customMessage": "<script>" }] }` | 400 or sanitized | 400 | Security |
| SET-NOTIF-009 | Very long customMessage | Valid auth + message 10000 chars | 400 or truncated | 400 | Boundary |
| SET-NOTIF-010 | Concurrent updates | Multiple simultaneous | Last write wins | 200 | Concurrency |

---

### Route: PUT /api/settings/deferrals

**Purpose:** Set block deferrals (temporary unblocks)

**Middleware:** `requireAuth`

**Validation (Zod):**
```typescript
{
  deferrals: z.array({
    domain: domainSchema,
    deferredUntil: z.string().transform(z.coerce.date())
  })
}
```

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| SET-DEFER-001 | Set deferral | Valid auth + `{ "deferrals": [{ "domain": "youtube.com", "deferredUntil": "2024-02-01T00:00:00Z" }] }` | 200, deferral set | 200 | Happy Path |
| SET-DEFER-002 | Set multiple deferrals | Valid auth + multiple deferrals | 200, all set | 200 | Happy Path |
| SET-DEFER-003 | Empty deferrals (clear all) | Valid auth + `{ "deferrals": [] }` | 200, cleared | 200 | Happy Path |
| SET-DEFER-004 | Past deferredUntil date | Valid auth + past date | 200, treated as expired | 200 | Edge Case |
| SET-DEFER-005 | Missing deferredUntil | Valid auth + `{ "deferrals": [{ "domain": "a.com" }] }` | 400, required | 400 | Validation |
| SET-DEFER-006 | Invalid date format | Valid auth + `{ "deferrals": [{ "domain": "a.com", "deferredUntil": "not-a-date" }] }` | 400, validation error | 400 | Validation |
| SET-DEFER-007 | Invalid domain | Valid auth + `{ "deferrals": [{ "domain": "!invalid", "deferredUntil": "2024-02-01" }] }` | 400, validation error | 400 | Validation |

---

## Sync API Routes

### Route: POST /api/sync

**Purpose:** Sync activity data from browser extension

**Middleware:** `requireAuth`, `syncRateLimit`, requires `X-Device-Id` header

**Validation (Zod):**
```typescript
{
  deviceId: z.string(),
  dailyActivity: z.array({
    domain: domainSchema,
    date: z.string().transform(z.coerce.date()),
    timeSeconds: z.number().int(),
    visitCount: z.number().int()
  }).optional(),
  intervals: z.array({
    domain: domainSchema,
    date: z.string().transform(z.coerce.date()),
    startedAt: z.string().transform(z.coerce.date()),
    endedAt: z.string().transform(z.coerce.date())
  }).optional(),
  settings: settingsSchema.optional()
}
```

**Database Operations:**
- upsertDailyActivity, updateTrackedSitesTotals, insertIntervals, upsertHourlyActivity, syncSettings, writeSyncLog

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| SYNC-001 | Sync daily activity | Valid auth + device header + `{ "deviceId": "device-1", "dailyActivity": [...] }` | 200, synced | 200 | Happy Path |
| SYNC-002 | Sync with intervals | Valid auth + device header + activity + intervals | 200, synced | 200 | Happy Path |
| SYNC-003 | Sync with settings | Valid auth + device header + settings object | 200, synced | 200 | Happy Path |
| SYNC-004 | Missing X-Device-Id header | Valid auth + no device header | 400, "Device ID required" | 400 | Validation |
| SYNC-005 | Empty sync payload | Valid auth + device header + `{}` | 200, valid (no-op) | 200 | Edge Case |
| SYNC-006 | Large batch (100 items) | Valid auth + 100 dailyActivity items | 200, synced | 200 | Performance |
| SYNC-007 | Rate limit exceeded (21/min) | 21 rapid sync requests | 429, rate limited | 429 | Rate Limit |
| SYNC-008 | Invalid domain in activity | Valid auth + `{ "dailyActivity": [{ "domain": "!invalid", ... }] }` | 400, validation error | 400 | Validation |
| SYNC-009 | Negative timeSeconds | Valid auth + `{ "dailyActivity": [{ "domain": "a.com", "date": "2024-01-01", "timeSeconds": -1, "visitCount": 1 }] }` | 400, validation error | 400 | Validation |
| SYNC-010 | Negative visitCount | Valid auth + negative visitCount | 400, validation error | 400 | Validation |
| SYNC-011 | endedAt before startedAt | Valid auth + interval with invalid times | 400, validation error | 400 | Validation |
| SYNC-012 | Duplicate domains in batch | Valid auth + same domain multiple times | 200, upserted | 200 | Edge Case |
| SYNC-013 | Concurrent syncs from same device | Multiple simultaneous syncs | 200, all processed | 200 | Concurrency |
| SYNC-014 | No authorization header | None | 401, unauthorized | 401 | Auth |
| SYNC-015 | Invalid token | Invalid auth header | 401, unauthorized | 401 | Auth |
| SYNC-016 | SQL injection in domain | `{ "dailyActivity": [{ "domain": "'; DROP TABLE users--", ... }] }` | 400, sanitized | 400 | Security |

---

### Route: POST /api/sync/migrate

**Purpose:** Full data migration from extension (includes trackedSites)

**Middleware:** Requires `X-Device-Id` header

**Validation:** Same as sync + trackedSites array

| Test ID | Description | Input | Expected Output | Status Code | Category |
|---------|-------------|-------|----------------|-------------|----------|
| SYNC-MIGRATE-001 | Full migration | Valid auth + device header + full data | 200, migrated | 200 | Happy Path |
| SYNC-MIGRATE-002 | Migration without trackedSites | Valid auth + standard sync data | 200, synced | 200 | Happy Path |
| SYNC-MIGRATE-003 | Missing X-Device-Id header | No device header | 400, required | 400 | Validation |
| SYNC-MIGRATE-004 | Large migration (1000+ sites) | Valid auth + large dataset | 200 or timeout | 200 | Performance |
| SYNC-MIGRATE-005 | No authorization header | None | 401, unauthorized | 401 | Auth |

---

## Security Test Scenarios

### Authentication & Authorization

| Test ID | Description | Test Method | Expected Result |
|---------|-------------|-------------|-----------------|
| SEC-AUTH-001 | Access protected route without token | GET /api/settings without Authorization header | 401 Unauthorized |
| SEC-AUTH-002 | Access with expired access token | GET /api/settings with expired JWT | 401 Unauthorized |
| SEC-AUTH-003 | Use revoked refresh token | POST /api/auth/refresh with revoked token | 401 Unauthorized |
| SEC-AUTH-004 | Access another user's resource | User A tries to access User B's data | 404 Not Found |
| SEC-AUTH-005 | Token in wrong format | Authorization: "InvalidFormat token" | 401 Unauthorized |
| SEC-AUTH-006 | Reuse old refresh token (should rotate) | POST /api/auth/refresh with used token | 401 Unauthorized |
| SEC-AUTH-007 | Brute force login attempts | 100 rapid login attempts | Rate limited at 10/min |
| SEC-AUTH-008 | JWT algorithm confusion | Token with alg: none | 401 Reject |
| SEC-AUTH-009 | JWT with wrong signing key | Token signed with wrong secret | 401 Reject |
| SEC-AUTH-010 | Cookie theft via XSS | Attempt XSS to steal access_token | 401/Cookies protected |

### SQL Injection

| Test ID | Description | Test Payload | Expected Result |
|---------|-------------|--------------|-----------------|
| SEC-SQL-001 | SQL injection in email register | `' OR 1=1 --` | 400 Validation Error |
| SEC-SQL-002 | SQL injection in email login | `' OR '1'='1` | 400/401 |
| SEC-SQL-003 | SQL injection in domain (categories) | `'; DROP TABLE users--` | 400 Validation Error |
| SEC-SQL-004 | SQL injection in domain (stats) | `' UNION SELECT * FROM users--` | 400 Validation Error |
| SEC-SQL-005 | SQL injection in fullName | `'); DELETE FROM users;--` | 400 Validation Error |

### XSS Prevention

| Test ID | Description | Test Payload | Expected Result |
|---------|-------------|--------------|-----------------|
| SEC-XSS-001 | XSS in fullName register | `<script>alert(1)</script>` | 400 or sanitized |
| SEC-XSS-002 | XSS in fullName profile | `<img src=x onerror=alert(1)>` | 400 or sanitized |
| SEC-XSS-003 | XSS in category name | `<svg onload=alert(1)>` | 400 or sanitized |
| SEC-XSS-004 | XSS in custom notification message | `javascript:alert(1)` | 400 or sanitized |

### Rate Limiting

| Test ID | Description | Test Method | Expected Result |
|---------|-------------|-------------|-----------------|
| SEC-RATE-001 | Auth rate limit exceeded | 11 POST /api/auth/login in 1 minute | 429 with Retry-After |
| SEC-RATE-002 | Sync rate limit exceeded | 21 POST /api/sync in 1 minute | 429 with Retry-After |
| SEC-RATE-003 | Rate limit from different IPs | Same user from different IPs | Separate limits per IP |
| SEC-RATE-004 | Rate limit header check | After rate limit | Retry-After header present |

### CSRF Protection

| Test ID | Description | Test Method | Expected Result |
|---------|-------------|-------------|-----------------|
| SEC-CSRF-001 | Cross-origin state change | POST from different origin | Depends on SameSite config |
| SEC-CSRF-002 | Cookie theft attempt | Access cookies via JavaScript | httpOnly prevents |

### Data Integrity & Access Control

| Test ID | Description | Test Method | Expected Result |
|---------|-------------|-------------|-----------------|
| SEC-DATA-001 | IDOR - View other user's stats | GET /api/stats/domain/userb.com with user A token | 404 |
| SEC-DATA-002 | IDOR - Modify other user's session | PATCH /api/pomodoro/sessions/[userB-id] with user A token | 404 |
| SEC-DATA-003 | IDOR - Delete other user's device | DELETE /api/stats/devices/[userB-device] with user A token | 404 |
| SEC-DATA-004 | Cascade delete verification | Delete user account | All user data deleted |
| SEC-DATA-005 | Transaction rollback | Partial failure during registration | No partial data saved |

---

## Performance Test Scenarios

### Load Testing

| Test ID | Description | Load | Metrics |
|---------|-------------|------|---------|
| PERF-001 | Concurrent user registrations | 50 users/second | < 2s response time |
| PERF-002 | Large stats export | 100k+ records | < 30s to generate |
| PERF-003 | Bulk sync operations | 100 devices syncing | < 5s per sync |
| PERF-004 | Stats aggregation | Date range 1 year | < 3s response |
| PERF-005 | Paginated list load | 100 pages requested | Consistent response time |

### Stress Testing

| Test ID | Description | Load | Expected |
|---------|-------------|------|----------|
| PERF-STRESS-001 | Auth endpoint stress | 1000 requests/min | Graceful degradation |
| PERF-STRESS-002 | Database connection exhaustion | High concurrent users | Proper error handling |
| PERF-STRESS-003 | Memory leak detection | Sustained load | No memory growth |

### Concurrency

| Test ID | Description | Scenario | Expected |
|---------|-------------|----------|----------|
| PERF-CONC-001 | Concurrent account deletion | 2 users delete same account | Only one succeeds |
| PERF-CONC-002 | Concurrent profile updates | 5 simultaneous updates | Last write wins |
| PERF-CONC-003 | Concurrent sync | Same device syncing | Data merged correctly |
| PERF-CONC-004 | Token refresh race | 2 refresh requests | One succeeds, one fails |

---

## Web Page Tests

### Authentication Pages

| Test ID | Description | Page | Expected |
|---------|-------------|------|----------|
| WEB-LOGIN-001 | Access login page | GET /login | 200, login form |
| WEB-LOGIN-002 | Already logged in redirect | GET /login with valid cookie | Redirect to /dashboard |
| WEB-REG-001 | Access register page | GET /register | 200, registration form |
| WEB-REG-002 | Registration disabled | GET /register when disabled | Redirect or show disabled message |

### Dashboard Pages

| Test ID | Description | Page | Expected |
|---------|-------------|------|----------|
| WEB-DASH-001 | Access dashboard unauthenticated | GET /dashboard without token | Redirect to /login |
| WEB-DASH-002 | Access dashboard authenticated | GET /dashboard with valid token | 200, dashboard content |
| WEB-ANALYTICS-001 | Analytics page loads | GET /analytics | 200, charts render |
| WEB-SITES-001 | Sites list page | GET /sites | 200, sites list |
| WEB-SITES-002 | Single site detail | GET /sites/example.com | 200, site stats |
| WEB-SETTINGS-001 | Settings pages | GET /settings/* | 200, settings forms |
| WEB-ACCOUNT-001 | Account page | GET /account | 200, account info |

### E2E Flows

| Test ID | Description | Flow |
|---------|-------------|------|
| WEB-E2E-001 | Complete user journey | Register → Login → View Dashboard → Logout |
| WEB-E2E-002 | Password change flow | Login → Account → Change Password → Verify |
| WEB-E2E-003 | Settings update flow | Login → Settings → Update → Verify persistence |

---

## Test Execution Recommendations

### Test Pyramid

```
        /\
       /E2E\          <- Few, slow, comprehensive (Playwright)
      /------\
     /Integration\   <- Moderate, cover all API routes (Supertest)
    /--------------\
   /    Unit        \ <- Many, fast, focused (Vitest)
  /------------------\
```

### Recommended Test Distribution

| Type | Count | Runtime | Trigger |
|------|-------|---------|---------|
| Unit | ~100+ tests | < 30s | Every commit |
| Integration | ~80 tests | < 2min | Every PR |
| E2E | ~20 flows | < 10min | Before release |
| Security | ~25 scenarios | < 5min | Weekly |
| Performance | ~10 scenarios | < 30min | Before release |

---



## E2E Playwright Tests

### Setup

```typescript
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: 'bun run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
});
```

### Shared Fixtures

```typescript
// tests/e2e/fixtures.ts
import { test as base } from '@playwright/test';
import { createTestUser } from '../factories/user.factory';
import { createTestJWT } from '../factories/token.factory';

type Fixtures = { authenticatedUser: { email: string; password: string } };

export const test = base.extend<Fixtures>({
  authenticatedUser: async ({ page }, use) => {
    const { user, rawPassword } = await createTestUser();
    // Set auth cookie directly for speed
    const token = await createTestJWT(user.id);
    await page.context().addCookies([
      { name: 'access_token', value: token, domain: 'localhost', path: '/' },
    ]);
    await use({ email: user.email, password: rawPassword });
  },
});
export { expect } from '@playwright/test';
```

### E2E Test: Registration Flow

| Test ID | Description | Steps | Assertions |
|---------|-------------|-------|------------|
| E2E-REG-001 | Full registration flow | Fill form, submit | Redirect to /dashboard, user name visible |
| E2E-REG-002 | Registration form validation | Leave email empty, submit | Inline error shown |
| E2E-REG-003 | Duplicate email error | Register existing email | "User already exists" message |
| E2E-REG-004 | Password too short | 7-char password | Validation message |
| E2E-REG-005 | Redirect when already logged in | Visit /register with cookie | Redirected to /dashboard |

```typescript
// tests/e2e/auth/register.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Registration Flow', () => {
  test('E2E-REG-001: successful registration redirects to dashboard', async ({ page }) => {
    await page.goto('/register');
    await page.getByLabel('Email').fill(`e2e-${Date.now()}@example.com`);
    await page.getByLabel('Password').fill('Password123!');
    await page.getByLabel('Full Name').fill('E2E Test User');
    await page.getByRole('button', { name: /register/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText('E2E Test User')).toBeVisible();
  });

  test('E2E-REG-002: shows validation when email is empty', async ({ page }) => {
    await page.goto('/register');
    await page.getByLabel('Password').fill('Password123!');
    await page.getByRole('button', { name: /register/i }).click();
    await expect(page.getByText(/email.*required/i)).toBeVisible();
  });

  test('E2E-REG-003: shows error for duplicate email', async ({ page }) => {
    await page.goto('/register');
    await page.getByLabel('Email').fill('test@example.com'); // pre-existing user
    await page.getByLabel('Password').fill('Password123!');
    await page.getByRole('button', { name: /register/i }).click();
    await expect(page.getByText(/already exists/i)).toBeVisible();
  });
});
```

### E2E Test: Login Flow

| Test ID | Description | Steps | Assertions |
|---------|-------------|-------|------------|
| E2E-LOGIN-001 | Successful login | Fill creds, submit | Redirect to /dashboard |
| E2E-LOGIN-002 | Wrong password | Enter wrong password | "Invalid credentials" shown |
| E2E-LOGIN-003 | Redirect to login from protected route | Visit /dashboard unauthenticated | Redirect to /login |
| E2E-LOGIN-004 | Logout clears session | Login → Logout → visit /dashboard | Redirected to /login |
| E2E-LOGIN-005 | Remember session across tabs | Login, open new tab, navigate to /dashboard | Authenticated |

```typescript
// tests/e2e/auth/login.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Login Flow', () => {
  test('E2E-LOGIN-001: successful login', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill('test@example.com');
    await page.getByLabel('Password').fill('Password123!');
    await page.getByRole('button', { name: /login|sign in/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
  });

  test('E2E-LOGIN-002: wrong password shows error', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill('test@example.com');
    await page.getByLabel('Password').fill('wrongpassword');
    await page.getByRole('button', { name: /login|sign in/i }).click();
    await expect(page.getByText(/invalid credentials/i)).toBeVisible();
  });

  test('E2E-LOGIN-003: unauthenticated redirect to /login', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);
  });

  test('E2E-LOGIN-004: logout clears session', async ({ page, context }) => {
    // Login first
    await page.goto('/login');
    await page.getByLabel('Email').fill('test@example.com');
    await page.getByLabel('Password').fill('Password123!');
    await page.getByRole('button', { name: /login|sign in/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    // Logout
    await page.getByRole('button', { name: /logout|sign out/i }).click();
    // Verify cookie cleared
    const cookies = await context.cookies();
    const accessToken = cookies.find(c => c.name === 'access_token');
    expect(accessToken).toBeUndefined();
    // Verify redirect
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);
  });
});
```

### E2E Test: Dashboard & Analytics

| Test ID | Description | Steps | Assertions |
|---------|-------------|-------|------------|
| E2E-DASH-001 | Dashboard renders when authenticated | Login → /dashboard | Stats sections visible |
| E2E-DASH-002 | Analytics page loads charts | /analytics | Recharts SVG elements present |
| E2E-DASH-003 | Sites list pagination | /sites?page=2 | Second page items shown |
| E2E-DASH-004 | Site detail page loads | /sites/example.com | Domain name in heading |
| E2E-DASH-005 | Settings page loads | /settings | Form fields visible |

```typescript
// tests/e2e/dashboard.spec.ts
import { test, expect } from './fixtures';

test.describe('Dashboard', () => {
  test('E2E-DASH-001: dashboard renders stats', async ({ page, authenticatedUser }) => {
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: /dashboard/i })).toBeVisible();
    await expect(page.locator('[data-testid="stats-summary"]')).toBeVisible();
  });

  test('E2E-DASH-002: analytics page renders charts', async ({ page, authenticatedUser }) => {
    await page.goto('/analytics');
    // Wait for recharts SVG
    await expect(page.locator('svg.recharts-surface')).toBeVisible({ timeout: 10000 });
  });

  test('E2E-DASH-005: settings page loads forms', async ({ page, authenticatedUser }) => {
    await page.goto('/settings');
    await expect(page.getByRole('form')).toBeVisible();
  });
});
```

### E2E Test: Settings Flows

| Test ID | Description | Steps | Assertions |
|---------|-------------|-------|------------|
| E2E-SET-001 | Block a domain | Settings → Blocked → Add "youtube.com" | Domain appears in list |
| E2E-SET-002 | Remove a blocked domain | Remove "youtube.com" from list | Domain removed from list |
| E2E-SET-003 | Update timezone preference | Settings → Preferences → Select "UTC" | Saved successfully |
| E2E-SET-004 | Change password successfully | Account → Change Password | Success message shown |
| E2E-SET-005 | Delete account flow | Account → Delete → confirm password | Redirected to /login, login fails |

```typescript
// tests/e2e/settings.spec.ts
import { test, expect } from './fixtures';

test.describe('Settings Flows', () => {
  test('E2E-SET-004: change password successfully', async ({ page, authenticatedUser }) => {
    await page.goto('/settings/account');
    await page.getByLabel(/current password/i).fill(authenticatedUser.password);
    await page.getByLabel(/new password/i).fill('NewPassword456!');
    await page.getByRole('button', { name: /change password/i }).click();
    await expect(page.getByText(/password.*changed|success/i)).toBeVisible();
  });
});
```

---

## Database & Schema Tests

These tests verify the Drizzle ORM schema, constraints, and query behaviours against a real test database.

### Schema Constraint Tests

| Test ID | Description | Operation | Expected |
|---------|-------------|-----------|----------|
| DB-SCHEMA-001 | users.email is unique | INSERT duplicate email | DB unique constraint error |
| DB-SCHEMA-002 | users.email is NOT NULL | INSERT user without email | DB NOT NULL constraint error |
| DB-SCHEMA-003 | Cascade: delete user removes refresh tokens | DELETE user | refreshTokens rows gone |
| DB-SCHEMA-004 | Cascade: delete user removes preferences | DELETE user | userPreferences row gone |
| DB-SCHEMA-005 | Cascade: delete user removes sessions | DELETE user | pomodoroSessions gone |
| DB-SCHEMA-006 | trackedSites(userId, domain) unique pair | INSERT duplicate (userId, domain) | UPSERT or constraint error |
| DB-SCHEMA-007 | dailyActivity(userId, domain, date) unique | INSERT duplicate | Upsert merges correctly |
| DB-SCHEMA-008 | refreshTokens – token column unique | INSERT duplicate token | Unique constraint error |

```typescript
// tests/integration/db/schema.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { db } from '@/lib/db';
import { users, userPreferences, refreshTokens } from '@/lib/db/schema';
import { sql } from 'drizzle-orm';
import { createTestUser } from '../../factories/user.factory';

describe('Database Schema Constraints', () => {
  it('DB-SCHEMA-001: rejects duplicate emails', async () => {
    const email = `unique-${Date.now()}@example.com`;
    await createTestUser({ email });
    await expect(createTestUser({ email })).rejects.toThrow();
  });

  it('DB-SCHEMA-003: cascade delete removes refresh tokens', async () => {
    const { user } = await createTestUser();
    await db.insert(refreshTokens).values({
      userId: user.id,
      token: `tok-${Date.now()}`,
      expiresAt: new Date(Date.now() + 86400000),
    });
    // Delete user
    await db.delete(users).where(sql`id = ${user.id}`);
    const tokens = await db.select().from(refreshTokens)
      .where(sql`user_id = ${user.id}`);
    expect(tokens).toHaveLength(0);
  });

  it('DB-SCHEMA-004: cascade delete removes userPreferences', async () => {
    const { user } = await createTestUser();
    await db.delete(users).where(sql`id = ${user.id}`);
    const prefs = await db.select().from(userPreferences)
      .where(sql`user_id = ${user.id}`);
    expect(prefs).toHaveLength(0);
  });
});
```

### Query Performance Tests

| Test ID | Description | Query | Constraint |
|---------|-------------|-------|-----------|
| DB-PERF-001 | Stats summary query (1 year range) | SELECT SUM grouped by date | < 200ms with index |
| DB-PERF-002 | Paginated sites list (page 50 of 100) | SELECT with OFFSET 1000 | < 100ms |
| DB-PERF-003 | Domain lookup with 1000 sites | SELECT WHERE domain='...' | < 20ms |
| DB-PERF-004 | Heatmap query (365 days) | SELECT hourly aggregation | < 300ms |

```typescript
// tests/integration/db/performance.test.ts
import { describe, it, expect } from 'vitest';
import { db } from '@/lib/db';
import { sql } from 'drizzle-orm';

describe('Query Performance', () => {
  it('DB-PERF-001: stats summary query completes within 200ms', async () => {
    const start = Date.now();
    await db.execute(sql`
      SELECT date, SUM(time_seconds), SUM(visit_count)
      FROM daily_activity
      WHERE user_id = 'perf-test-user'
        AND date BETWEEN '2023-01-01' AND '2024-01-01'
      GROUP BY date
    `);
    expect(Date.now() - start).toBeLessThan(200);
  });
});
```

### Data Integrity Tests

| Test ID | Description | Scenario | Expected |
|---------|-------------|----------|----------|
| DB-INT-001 | Registration transaction rolls back on failure | Simulate failure after user INSERT | No partial user data |
| DB-INT-002 | Sync upsert is idempotent | Sync same data twice | Counts not doubled |
| DB-INT-003 | Soft-deleted user is not returned | deletedAt set | Auth login returns 401 |
| DB-INT-004 | Token rotation – old token revoked | Refresh → old token unusable | 401 on second use |
| DB-INT-005 | Stats delete removes all related tables | DELETE stats data | dailyActivity, intervals, hourly all empty |

```typescript
// tests/integration/db/integrity.test.ts
import { describe, it, expect } from 'vitest';
import { db } from '@/lib/db';
import { dailyActivity, activityIntervals, hourlyActivity } from '@/lib/db/schema';
import { sql } from 'drizzle-orm';
import { createTestUser } from '../../factories/user.factory';

describe('Data Integrity', () => {
  it('DB-INT-002: sync upsert does not double-count', async () => {
    const { user } = await createTestUser();
    const record = { userId: user.id, domain: 'example.com', date: '2024-01-01', timeSeconds: 100, visitCount: 5 };
    // Insert same record twice
    for (let i = 0; i < 2; i++) {
      await db.insert(dailyActivity).values(record)
        .onConflictDoUpdate({ target: [dailyActivity.userId, dailyActivity.domain, dailyActivity.date],
          set: { timeSeconds: record.timeSeconds, visitCount: record.visitCount }
        });
    }
    const [row] = await db.select().from(dailyActivity)
      .where(sql`user_id = ${user.id} AND domain = 'example.com'`);
    expect(row.timeSeconds).toBe(100); // not 200
    expect(row.visitCount).toBe(5);   // not 10
  });
});
```

---

## CI/CD Integration

### GitHub Actions Workflow

```yaml
# .github/workflows/test.yml
name: Test Suite

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

env:
  DATABASE_URL: postgresql://postgres:postgres@localhost:5432/tracksy_test
  JWT_SECRET: test-secret-key-32-chars-minimum!
  NODE_ENV: test

jobs:
  unit-tests:
    name: Unit & Integration Tests
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_USER: postgres
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: tracksy_test
        ports: ['5432:5432']
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
      - uses: actions/checkout@v4
      - uses: oven-sh/setup-bun@v2
        with:
          bun-version: latest

      - name: Install dependencies
        run: bun install

      - name: Run DB migrations
        run: bun run db:migrate

      - name: Run Unit Tests
        run: bun run test --coverage

      - name: Upload coverage
        uses: actions/upload-artifact@v4
        with:
          name: coverage-report
          path: coverage/

  e2e-tests:
    name: E2E Tests
    runs-on: ubuntu-latest
    needs: unit-tests
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_USER: postgres
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: tracksy_test
        ports: ['5432:5432']
        options: >-
          --health-cmd pg_isready

    steps:
      - uses: actions/checkout@v4
      - uses: oven-sh/setup-bun@v2

      - name: Install dependencies
        run: bun install

      - name: Install Playwright browsers
        run: bunx playwright install --with-deps chromium

      - name: Run DB migrations
        run: bun run db:migrate

      - name: Run E2E Tests
        run: bunx playwright test

      - name: Upload Playwright report
        uses: actions/upload-artifact@v4
        if: always()
        with:
          name: playwright-report
          path: playwright-report/
```

### NPM/Bun Scripts

```json
// Add to package.json scripts:
{
  "test": "vitest run",
  "test:watch": "vitest",
  "test:coverage": "vitest run --coverage",
  "test:unit": "vitest run tests/unit",
  "test:integration": "vitest run tests/integration",
  "test:e2e": "playwright test",
  "test:e2e:ui": "playwright test --ui",
  "test:security": "node tests/security/run.mjs"
}
```

### Test Coverage Goals

| Layer | Target Coverage | Current | Tool |
|-------|----------------|---------|------|
| Validators (`lib/validators`) | **100%** | – | Vitest |
| Auth middleware | **95%** | – | Vitest |
| Rate-limit middleware | **90%** | – | Vitest |
| API Route Handlers | **80%** | – | Vitest + Supertest |
| DB Query helpers | **80%** | – | Vitest (integration) |
| React Components | **60%** | – | Vitest + @testing-library |
| E2E Flows | **20 critical flows** | – | Playwright |

### Pre-commit Hook (Husky)

```bash
# Install husky
bun add -d husky
bunx husky init

# .husky/pre-commit
echo "Running unit tests..."
bun run test:unit
echo "Running type check..."
bun run typecheck
```

### Test Reporting

```typescript
// vitest.config.ts (add reporters)
reporters: ['verbose', ['junit', { outputFile: 'test-results/junit.xml' }]],
```

Key dashboards to monitor:
- **Coverage badges** via Codecov or Coveralls
- **Flaky test tracking** via GitHub Actions test summary
- **Performance regression** via k6 cloud or Grafana

---

## Appendix: Test Data Fixtures

### Sample Users

```json
[
  {
    "email": "test@example.com",
    "password": "Password123!",
    "fullName": "Test User"
  },
  {
    "email": "admin@example.com",
    "password": "Admin123!",
    "fullName": "Admin User"
  },
  {
    "email": "deleted@example.com",
    "password": "Deleted123!",
    "fullName": "Deleted User",
    "deletedAt": "2024-01-01T00:00:00Z"
  }
]
```

### Sample Domains

```json
[
  "google.com",
  "facebook.com",
  "youtube.com",
  "twitter.com",
  "github.com"
]
```

### Sample Daily Activity Payload (Sync)

```json
{
  "deviceId": "device-test-001",
  "dailyActivity": [
    { "domain": "google.com", "date": "2024-01-01", "timeSeconds": 1800, "visitCount": 12 },
    { "domain": "github.com", "date": "2024-01-01", "timeSeconds": 3600, "visitCount": 5 }
  ],
  "intervals": [
    {
      "domain": "google.com",
      "date": "2024-01-01",
      "startedAt": "2024-01-01T09:00:00Z",
      "endedAt": "2024-01-01T09:30:00Z"
    }
  ]
}
```

---

**Document Version:** 2.0  
**Last Updated:** 2026-03-01  
**Maintained By:** QA Team
