# Core Services

This document describes the core services in Tracksy Web.

---

## Authentication Service

Located: `lib/auth/`

### JWT Functions

Located: `lib/auth/jwt.ts`

#### `signAccessToken(payload): Promise<string>`

Creates a new JWT access token.

```typescript
const token = await signAccessToken({
  userId: 'uuid',
  email: 'user@example.com'
})
```

**Algorithm**: HS256
**Payload**: `{ userId, email }`
**Expiry**: Configured in `config.auth.accessExpires` (default: 720m / 12 hours)

---

#### `verifyAccessToken(token): Promise<AccessTokenPayload>`

Validates and decodes an access token.

```typescript
const payload = await verifyAccessToken(token)
// { userId: 'uuid', email: 'user@example.com' }
```

**Throws**: Error if token is invalid/expired

---

#### `signRefreshToken(): string`

Generates a cryptographically secure random refresh token.

```typescript
const refreshToken = signRefreshToken()
// 128-character hex string
```

---

#### `hashToken(token): string`

Hashes a token for secure storage (SHA-256).

```typescript
const hash = hashToken(refreshToken)
// 64-character hex string
```

---

#### `verifyGoogleToken(idToken): Promise<{userId, email}>`

Verifies a Google OAuth ID token.

```typescript
const { userId, email } = await verifyGoogleToken(googleIdToken)
```

**Features**:
- Verifies signature against Google's JWKS
- Validates issuer (`accounts.google.com`)
- Validates audience (client ID)
- Extracts user info from payload

**Google JWKS Caching**:
- Cache TTL: 6 hours
- Stored in module-level Map

---

### Auth Middleware

Located: `lib/auth/middleware.ts`

#### `requireAuth(headers): Promise<AuthUser>`

Validates authentication and extracts user info.

```typescript
export async function requireAuth(headers: Headers): Promise<AuthUser> {
  // AuthUser: { userId: string, email: string }
}
```

**Token Sources** (in order):
1. `Authorization: Bearer <token>` header
2. `access_token` cookie

**Throws**: Error if no token or invalid

**Usage in API Routes**:
```typescript
export async function GET(request: Request) {
  const { userId, email } = await requireAuth(request.headers)
  // ... handler logic
}
```

---

## Sync Service

Located: `lib/sync/upsert.ts`

### `registerDevice(userId, deviceId, deviceName?, userAgent?)`

Registers or updates a sync device.

```typescript
await registerDevice(
  'user-uuid',
  'device-123',
  'Chrome on MacBook',
  'Mozilla/5.0...'
)
```

**Upsert**: Updates `lastSeen` if device exists

---

### `upsertDailyActivity(userId, rows)`

Batch inserts/updates daily activity records.

```typescript
await upsertDailyActivity('user-uuid', [
  { domain: 'github.com', date: new Date(), timeSeconds: 3600, visitCount: 5 },
  { domain: 'youtube.com', date: new Date(), timeSeconds: 1800, visitCount: 3 },
])
```

**Features**:
- Batch size: 100 rows
- Normalizes domains via `cleanDomain()`
- Uses `ON CONFLICT DO UPDATE` for upsert
- Aggregates: `GREATEST(existing, new)` for time/visits

---

### `upsertHourlyActivity(userId, rows)`

Similar to daily, but for hourly granularity.

---

### `updateTrackedSitesTotals(userId)`

Recalculates totals in `trackedSites` table from `dailyActivity`.

**Called**: After sync to keep totals in sync

---

## AI Services

Located: `lib/ai/`

### Evaluator

Located: `lib/ai/evaluator.ts`

#### `evaluateGoals(userId, date, transaction?)`

Computes goal progress for a specific date.

**Process**:
1. Fetches active goals for user
2. For each goal:
   - Queries `dailyActivity` for actual value
   - Considers scope (total/domain/category)
   - Determines if goal is met
3. Deletes existing progress for date
4. Inserts new progress records

---

#### `evaluateFocusBlock(blockId, transaction?)`

Calculates adherence score for a focus block.

**Process**:
1. Gets focus block details
2. Queries blocked domains/categories during block time
3. Calculates distraction time
4. Computes adherence: `100 - (distraction / duration) * 100`
5. Updates block with score

---

### Rules Engine

Located: `lib/ai/rules.ts`

Provides rule-based suggestions and insights.

**Example Rules**:
- Detect excessive social media usage
- Identify productive vs unproductive time
- Suggest focus blocks when distracted

---

### Page Classifier

Located: `lib/ai/page-classifier.ts`

Classifies web pages into categories.

**Methods**:
- URL-based classification
- Domain matching
- Content-based (if page content available)

---

## Database Client

Located: `lib/db/client.ts`

```typescript
import { db } from '@/lib/db/client'

// Query examples
const users = await db.select().from(usersTable).where(...)
const [user] = await db.insert(usersTable).values(...).returning()
```

---

## Configuration

Located: `lib/config.ts`

Central configuration management.

```typescript
import { config } from '@/lib/config'

config.database.url      // DATABASE_URL
config.auth.jwtSecret   // JWT_SECRET
config.google.clientId   // GOOGLE_CLIENT_ID
```

**Types**:
- `config.database` - Database settings
- `config.auth` - Auth settings
- `config.google` - Google OAuth settings
- `config.rateLimit` - Rate limit configs

---

## Related Files

| File | Purpose |
|------|---------|
| `lib/auth/jwt.ts` | JWT operations |
| `lib/auth/middleware.ts` | Auth middleware |
| `lib/auth/password.ts` | Password hashing |
| `lib/sync/upsert.ts` | Data sync |
| `lib/ai/evaluator.ts` | Goal/block evaluation |
| `lib/ai/rules.ts` | Rule engine |
| `lib/ai/page-classifier.ts` | Page classification |
| `lib/db/client.ts` | DB client |
| `lib/config.ts` | Configuration |
