# Tracksy Web App — Code Analysis

## Executive Summary

Tracksy is a well-conceived browser-activity tracking web app built on a modern, solid stack (Next.js 15, React 19, Drizzle ORM, PostgreSQL, Zod, jose). The AI that wrote it made generally good architectural choices: a clean monorepo layout, schema-first database design with 16 well-indexed tables, Zod validation on every API boundary, and a proper refresh-token rotation strategy. For a first AI-generated iteration, the code is readable, consistent in convention, and production-viable with targeted improvements.

That said, there are meaningful gaps that should be addressed before a real deployment. The most critical are: **no authentication guard on the dashboard routes** (anyone can browse `/dashboard` in a browser), **N+1 database write loops** in the sync critical path, **hardcoded fallback secrets** in `dev` mode that could leak into staging, and **no rate-limiter implementation** despite config values existing for it. The UI layer also has several hardcoded placeholder strings and a `dateRange` state that is maintained in the layout but never passed down to data-fetching pages.

On balance, this is a strong foundation. The priority order for fixes is: security gaps → performance bottlenecks → architectural wiring → UX polish → tests.

---

## 1. Code Quality & Maintainability

### ✅ Strengths
- Naming is consistent (camelCase TS, snake_case SQL), file layout follows Next.js App Router conventions.
- `lib/config.ts` is a clean single-source-of-truth for env vars with typed helpers (`required`, `optional`, `flag`, `num`).
- Validators in `lib/validators/index.ts` are neatly namespaced and reused across both API routes and the sync service.
- `lib/db/schema.ts` is a well-structured, single-file schema with all FK constraints and unique indexes declared inline.

### ⚠️ Issues

**Dead / duplicate code**

`sync.base` and `sync.sync` in the validators are identical — `sync.base` is never used:
```ts
// lib/validators/index.ts — lines 114-126
// sync.base and sync.sync are identical objects. Remove sync.base.
export const sync = {
  sync: z.object({ ... }),  // keep only this one
}
```

**Hardcoded UI strings** — the sidebar shows `user@example.com` twice in `(dashboard)/layout.tsx` (lines 115–116) and the Logout button does nothing:
```ts
// layout.tsx line 115-121
<p className="text-sm font-medium text-gray-200 truncate">user@example.com</p>
<p className="text-xs text-gray-500 truncate">user@example.com</p>
...
<button ...>Logout</button>  {/* no onClick, no auth state */}
```
The user profile and logout in the sidebar are completely non-functional.

**`any` types in dashboard** — `dashboard/page.tsx` uses `useState<any>` for `summary` and `compare`. These should be typed from the API response shapes.

**Disconnected `dateRange` state** — the layout (line 46) maintains a `dateRange` state and renders a date-range selector, but it is never passed to child pages. The dashboard page independently fetches today's data and ignores the selector entirely.

---

## 2. Architecture & Design

### ✅ Strengths
- Clear separation: `app/` (Next.js routes/pages), `lib/` (business logic, DB, auth, utils), `components/` (UI).
- Feature flags from env vars are a great pattern for a growing product.
- Refresh token rotation (old token revoked on every refresh) is implemented correctly.
- Domain normalisation via `cleanDomain()` is applied consistently at write time, preventing duplicate tracking for `www.github.com` vs `github.com`.

### ⚠️ Issues

**No middleware-level auth for dashboard routes**

The `(dashboard)/layout.tsx` is a `'use client'` component that renders immediately — there is no server-side redirect or check that a session exists. An unauthenticated user can navigate to `/dashboard` and see the shell (it will then fail API calls, but that's still a UX and security concern).

The correct fix is a Next.js [Middleware](https://nextjs.org/docs/app/building-your-application/routing/middleware) file at the project root:

```ts
// middleware.ts (new file at project root)
import { NextRequest, NextResponse } from 'next/server'
import { verifyAccessToken } from '@/lib/auth/jwt'

const PUBLIC_PATHS = ['/login', '/register', '/api/auth']

export async function middleware(req: NextRequest) {
  const isPublic = PUBLIC_PATHS.some(p => req.nextUrl.pathname.startsWith(p))
  if (isPublic) return NextResponse.next()

  const token = req.cookies.get('access_token')?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url))

  try {
    await verifyAccessToken(token)
    return NextResponse.next()
  } catch {
    return NextResponse.redirect(new URL('/login', req.url))
  }
}

export const config = { matcher: ['/((?!_next|favicon.ico).*)'] }
```
> [!IMPORTANT]
> The app currently stores tokens in JavaScript (memory/localStorage via the client). Moving to **HttpOnly cookies** is strongly recommended (see Security section).

**User creation is not wrapped in a transaction**

In `register/route.ts` and `google/route.ts`, a user row is inserted, then 4 more rows are inserted in separate `await` calls (userPreferences, pomodoroSettings, notificationSettings, extensionMetadata). If any of those fail, you have a partially-created user:

```ts
// Recommended: wrap in a transaction
await db.transaction(async (tx) => {
  const [user] = await tx.insert(users).values({ ... }).returning(...)
  await tx.insert(userPreferences).values({ userId: user.id })
  await tx.insert(pomodoroSettings).values({ userId: user.id })
  await tx.insert(notificationSettings).values({ userId: user.id })
  await tx.insert(extensionMetadata).values({ userId: user.id })
})
```

**`syncSettings` uses delete-then-insert (not atomic)**

`lib/sync/upsert.ts` deletes all blocked domains and then re-inserts them. If the server crashes between delete and insert, the user loses their blocked list. Use `onConflictDoUpdate` instead, or wrap in a transaction.

---

## 3. Security

### 🔴 Critical

**Hardcoded fallback secrets in `lib/config.ts`**

```ts
// lines 8-9 — these defaults will be used if JWT_SECRET is not set in .env
if (isDev && key === 'JWT_SECRET') {
  return process.env.JWT_SECRET || 'dev-secret-key-for-testing-only'
}
```
If this code is deployed to staging without a `.env` (common), tokens signed with `dev-secret-key-for-testing-only` will be accepted in production. Remove the fallback and let `required()` throw:
```ts
throw new Error(`[config] Required environment variable missing: ${key}`)
```

**Access tokens returned in JSON body (XSS risk)**

If the client stores the `accessToken` in `localStorage`, it is vulnerable to XSS. The industry best practice is to use **HttpOnly, Secure, SameSite=Strict cookies**:

```ts
// In login/register response:
const response = NextResponse.json({ user, emailVerified })
response.cookies.set('access_token', accessToken, {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 15 * 60, // 15 minutes
  path: '/',
})
return response
```

**Google JWT JWKS cache never expires**

`lib/auth/jwt.ts` caches Google's public keys in a module-level `Map` that lives forever. When Google rotates keys (every ~6 hours), new tokens signed with a new `kid` will correctly trigger a re-fetch, but **revoked keys will be cached indefinitely**. Add a TTL:

```ts
let cachedGoogleKeys: Map<string, { key: JWK; fetchedAt: number }> = new Map()
const CACHE_TTL_MS = 6 * 60 * 60 * 1000 // 6 hours

async function getGoogleKey(kid: string) {
  const cached = cachedGoogleKeys.get(kid)
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached.key
  }
  // re-fetch ...
}
```

**Sync route is authenticated only by `X-Device-Id` header (no JWT)**

`app/api/sync/route.ts` does **not** call `requireAuth`. It trusts the `X-Device-Id` header and looks up the device in the DB. If an attacker guesses or extracts a `deviceId`, they can write arbitrary activity data for that device's associated user. This should require a JWT in addition to the device ID.

**No rate limiting implementation**

`lib/config.ts` exports `config.rateLimit.syncPerMinute` and `config.rateLimit.authPerMinute` but there is **no actual rate limiting middleware** anywhere in the codebase. These config values are dead code. Add an in-memory or Redis-backed rate limiter (e.g., `@upstash/ratelimit` or a simple `Map`-based sliding window).

### 🟡 Medium

**`domain` field is not validated for format in Zod schemas**

Validators accept `domain: z.string()` — no min/max length, no format check. A malicious client could send 10,000-character strings or inject special characters. Add `.max(253).regex(/^[a-z0-9.-]+$/)`.

**`refreshToken` is returned in the JSON response body**

Same concern as the access token — should be an HttpOnly cookie.

---

## 4. Performance & Efficiency

### 🔴 Critical: N+1 writes in `upsertDailyActivity`

```ts
// lib/sync/upsert.ts lines 64-82
for (const row of cleanedRows) {
  await db.insert(dailyActivity).values({ ... }).onConflictDoUpdate(...)
}
```
This executes one SQL statement per row. For 500 rows (the max), that's 500 round-trips. Use **batch upsert**:

```ts
// Drizzle supports batching natively
const BATCH_SIZE = 100
for (let i = 0; i < cleanedRows.length; i += BATCH_SIZE) {
  const batch = cleanedRows.slice(i, i + BATCH_SIZE)
  await db.insert(dailyActivity)
    .values(batch.map(row => ({ userId, ...row })))
    .onConflictDoUpdate({
      target: [dailyActivity.userId, dailyActivity.domain, dailyActivity.date],
      set: {
        timeSeconds: sql`GREATEST(${dailyActivity.timeSeconds}, EXCLUDED.time_seconds)`,
        visitCount:  sql`GREATEST(${dailyActivity.visitCount},  EXCLUDED.visit_count)`,
        updatedAt:   new Date(),
      },
    })
}
```
The same pattern applies to `upsertHourlyActivity` and `updateTrackedSitesTotals`.

### 🟡 `updateTrackedSitesTotals` runs a full table scan per sync

This function re-aggregates **all** historical `dailyActivity` rows for the user on every sync. For users with months of data, this query will be slow. Consider:
- Maintaining an incremental aggregate (update only the affected domains)
- Or moving to a materialized view refreshed periodically

### 🟡 Dashboard page re-fetches on every mount with no caching

The dashboard `useEffect` fires 3 parallel fetches (`summary`, `compare`, `settings`) with no caching, deduplication, or stale-while-revalidate. Add SWR or React Query, or leverage Next.js `fetch` cache:
```ts
// In API routes, add cache headers
response.headers.set('Cache-Control', 's-maxage=60, stale-while-revalidate=300')
```

### 🟡 `upsertHourlyActivity` re-fetches all intervals for a date

For every date in the sync payload, all `activityIntervals` rows are fetched into memory and re-aggregated. This will degrade at scale. An incremental approach or a DB-side aggregation query would be more efficient.

---

## 5. Error Handling & Logging

### ✅ Strengths
- All route handlers wrap Zod parsing and return structured `{ error, details }` responses.
- The sync route writes a `sync_log` entry on both success and failure.

### ⚠️ Issues

- **DB errors are not caught in most routes** — `login/route.ts`, `register/route.ts`, `google/route.ts` have no try/catch around DB calls. A DB timeout will return an unhandled 500 with a raw Next.js error page, leaking stack trace info.
- **`console.error` in dashboard** (line 233) — client-side errors are silently swallowed and the user sees nothing. Add a visible error state.
- **Sync truncation is silent to the caller** — when data is truncated (lines 69–79 of `sync/route.ts`), the response still returns `{ ok: true }`. The caller has no way to know their data was discarded. Return a `truncated: true` flag or a `422`.

```ts
// Better error handling for API routes
export async function POST(request: Request) {
  try {
    // ... handler logic
  } catch (error) {
    console.error('[login] Unexpected error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
```

---

## 6. Testing & Reliability

**There are zero tests** in the repository (no `__tests__` directory, no `*.test.ts` files, no `vitest` or `jest` in `package.json`).

### Recommended testing strategy (priority order)

| Priority | What to test | Tooling |
|---|---|---|
| 1 | Auth flows (login, register, refresh, logout, Google) | Vitest + supertest / Next.js test utils |
| 2 | Sync upsert logic (`upsertDailyActivity`, `syncSettings`) | Vitest with an in-memory Postgres (via `pg-mem`) |
| 3 | JWT signing & verification | Vitest unit tests |
| 4 | `cleanDomain()` edge cases | Vitest unit tests |
| 5 | Dashboard UI rendering | Playwright or Cypress e2e |

```bash
# Add to package.json
"vitest": "^1.0.0",
"@vitest/coverage-v8": "^1.0.0",
"supertest": "^7.0.0"
```

---

## 7. Best Practices & Modern Standards

| Area | Finding |
|---|---|
| **bcrypt cost factor** | `bcrypt.hash(password, 12)` — cost 12 is fine, consider bumping to 13 for new deployments |
| **`refreshExpires` parsing** | `parseInt(config.auth.refreshExpires.replace('d', ''), 10)` is fragile — will silently produce `NaN` if the format changes to `90d5h`. The `jose` library already handles duration strings natively |
| **`isNull(refreshTokens.revokedAt)` missing on logout lookup** | `logout/route.ts` line 36–41 does not check `isNull(revokedAt)` when looking up the token to revoke — not a functional bug, but it means double-revoking is silently accepted |
| **React 19 `use()` hook** | `dashboard/page.tsx` line 210 uses `searchParams.then(setParams)` inside a `useEffect` to unwrap a Promise — in React 19, the `use()` hook is the idiomatic way to do this |
| **`tailwindcss` in dependencies** | `tailwindcss`, `autoprefixer`, and `postcss` should be in `devDependencies`, not `dependencies` |
| **No `Content-Security-Policy` header** | `next.config.ts` has no security headers. At minimum, add `X-Frame-Options`, `X-Content-Type-Options`, and a `CSP` header |

---

## 8. Actionable Improvements (Prioritised)

### 🔴 High Priority (Security / Correctness)

1. **Add Next.js Middleware** to redirect unauthenticated users away from dashboard routes.
2. **Move tokens to HttpOnly cookies** to eliminate XSS risk.
3. **Remove hardcoded fallback secrets** in `lib/config.ts`.
4. **Add JWT auth to the sync route** — `X-Device-Id` alone is insufficient.
5. **Wrap user creation in a DB transaction** (register, google routes).
6. **Implement actual rate limiting** — the config values exist but nothing enforces them.

### 🟡 Medium Priority (Performance / Architecture)

7. **Batch upserts** in `upsertDailyActivity`, `upsertHourlyActivity`, `updateTrackedSitesTotals`.
8. **Wire `dateRange` from layout to pages** — currently the date-range selector is decorative.
9. **Fix sidebar user info** — fetch real session data; make Logout functional.
10. **Add try/catch to all DB calls** in API routes to avoid raw 500s.
11. **Add TTL to Google JWKS cache**.

### 🟢 Low Priority (Polish / Maintenance)

12. **Add Vitest + at least unit tests** for auth, validators, and `cleanDomain`.
13. **Move `tailwindcss`/`autoprefixer`/`postcss` to `devDependencies`**.
14. **Add domain format validation** to Zod sync schemas.
15. **Type `useState<any>`** in the dashboard page.
16. **Remove `sync.base`** duplicate from validators.
17. **Add security headers** to `next.config.ts`.
18. **Return `truncated: true`** in the sync response when rows are dropped.

---

## Conclusion

Tracksy is a competent, well-structured codebase with a clear domain model and sensible choices at nearly every layer. The AI author clearly understood the problem space and applied modern patterns — feature flags, Drizzle ORM, Zod validation, token rotation — consistently. The biggest risks are the missing authentication guard on dashboard routes and the lack of rate limiting, both of which would be straightforward to address with the patterns already present in the codebase.

The performance issue with N+1 writes in the sync path is the most impactful technical debt and should be addressed before the app sees meaningful traffic. Everything else is polish and hardening. With 2–3 focused iterations, this app would be production-ready.
