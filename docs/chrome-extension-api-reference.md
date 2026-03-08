# Tracksy — Chrome Extension API Reference

**Version:** 1.0  
**Base URL:** `https://<your-tracksy-host>` (e.g. `https://app.tracksy.io`)  
**Content-Type:** `application/json` for all request bodies unless noted.  
**Auth mechanism:** Bearer JWT — send the `accessToken` in every authenticated request.

---

## Table of Contents

1. [Overview & Sync Lifecycle](#1-overview--sync-lifecycle)
2. [Authentication](#2-authentication)
   - [Register](#21-register)
   - [Login](#22-login)
   - [Google OAuth Login](#23-google-oauth-login)
   - [Refresh Token](#24-refresh-token)
   - [Logout](#25-logout)
   - [Get Current User](#26-get-current-user)
3. [Device Registration (Automatic)](#3-device-registration-automatic)
4. [Reading Settings from Server](#4-reading-settings-from-server)
5. [Core Sync (Incremental)](#5-core-sync-incremental)
6. [Historical Migration (First-Time Sync)](#6-historical-migration-first-time-sync)
7. [Field Schemas](#7-field-schemas)
   - [dailyActivity](#71-dailyactivity)
   - [intervals](#72-intervals)
   - [pageVisits](#73-pagevisits)
   - [settings](#74-settings)
   - [trackedSites (migrate only)](#75-trackedsites-migrate-only)
8. [Rate Limits](#8-rate-limits)
9. [Error Responses](#9-error-responses)
10. [Domain Format Rules](#10-domain-format-rules)
11. [End-to-End Implementation Guide](#11-end-to-end-implementation-guide)

---

## 1. Overview & Sync Lifecycle

The Chrome extension is the **sole data producer**. The backend is the **single source of truth**. The sync flow is:

```
Install → Register User (if new) → First Sync (migrate)  ← device auto-registered here
         → Read Settings from Server (GET /api/settings)
         → Periodic Sync every N minutes (incremental)
         → Token Refresh before expiry
```

### Key Rules

| Rule | Detail |
|------|--------|
| Device ID | Must be a stable, unique string per browser profile. Generate once with `crypto.randomUUID()` at install time and persist in `chrome.storage.local`. Never regenerate unless reinstalling. |
| Access Token TTL | Configurable via JWT_ACCESS_EXPIRES env var (default: 720m / 12h). Proactively refresh before expiry. |
| Refresh Token TTL | 90 days. Rotate on every use. |
| Sync Frequency | Recommended: every 5 minutes during active browsing, or on browser idle. |
| Batch Size | Max **500** rows per `dailyActivity`, max **2000** rows per `intervals` and `pageVisits`. Rows exceeding these limits are silently truncated. Split large payloads. |
| Idempotency | `dailyActivity` uses upsert (safe to re-send). `intervals` uses `ON CONFLICT DO NOTHING` (safe to re-send). |

---

## 2. Authentication

### 2.1 Register

Create a new Tracksy account. Only available if the server has registration enabled.

```
POST /api/auth/register
```

**Request Body**

```json
{
  "email": "user@example.com",
  "password": "minimum8chars",
  "fullName": "Jane Doe"
}
```

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `email` | `string` | ✅ | Valid email address |
| `password` | `string` | ✅ | Minimum 8 characters |
| `fullName` | `string` | ❌ | Display name |

**Response `200 OK`**

```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "fullName": "Jane Doe",
    "avatarUrl": null,
    "timezone": null,
    "emailVerified": true,
    "createdAt": "2026-03-06T10:00:00.000Z",
    "updatedAt": "2026-03-06T10:00:00.000Z"
  },
  "accessToken": "<jwt>",
  "refreshToken": "<opaque-token>",
  "emailVerified": true
}
```

> **Store**: `accessToken`, `refreshToken`, `user.id` in `chrome.storage.local`.

---

### 2.2 Login

Authenticate an existing user.

```
POST /api/auth/login
```

**Request Body**

```json
{
  "email": "user@example.com",
  "password": "yourpassword"
}
```

| Field | Type | Required |
|-------|------|----------|
| `email` | `string` | ✅ |
| `password` | `string` | ✅ |

**Response `200 OK`** — same shape as [Register](#21-register) response.

---

### 2.3 Google OAuth Login

Authenticate (or auto-register) a user via Google. Requires a valid Google `idToken` obtained client-side via the Google Identity API. Only available if the server has `googleAuth` enabled.

```
POST /api/auth/google
```

**Request Body**

```json
{
  "idToken": "<google-id-token-from-google-identity-services>",
  "deviceId": "550e8400-e29b-41d4-a716-446655440000"
}
```

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `idToken` | `string` | ✅ | Google ID token from `google.accounts.id.initialize` callback |
| `deviceId` | `string` | ❌ | Associates the new refresh token with this device |

**Behavior:**
- If the Google account is already linked → logs in the existing user
- If a Tracksy account with the same email already exists → links Google to that account
- If neither exists → auto-creates a new Tracksy account (email verified automatically)

**Response `200 OK`** — same shape as [Register](#21-register) response. `emailVerified` is always `true` for Google-authenticated users.

> **Note:** Returns `403` if Google auth is disabled on the server.

---

### 2.4 Refresh Token

Exchange an expired (or soon-to-expire) `accessToken` for a fresh pair. The old refresh token is **immediately invalidated** — store the new one.

```
POST /api/auth/refresh
```

**Request Body**

```json
{
  "refreshToken": "<opaque-token-from-login>",
  "deviceId": "your-device-uuid"
}
```

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `refreshToken` | `string` | ✅ | The refresh token from login/previous refresh |
| `deviceId` | `string` | ❌ | Associate the new refresh token with a device |

**Response `200 OK`**

```json
{
  "accessToken": "<new-jwt>",
  "refreshToken": "<new-opaque-token>"
}
```

> **Important:** Replace both tokens in storage immediately. The old refresh token is now revoked.

---

### 2.5 Logout

Revoke the refresh token and clear server-side session.

```
POST /api/auth/logout
Authorization: Bearer <accessToken>
```

**Request Body**

```json
{
  "refreshToken": "<current-refresh-token>"
}
```

**Response `200 OK`**

```json
{ "ok": true }
```

---

### 2.6 Get Current User

Fetch the authenticated user's profile. Use this on extension startup to verify the token and populate the UI.

```
GET /api/auth/me
Authorization: Bearer <accessToken>
```

**Response `200 OK`**

```json
{
  "id": "uuid",
  "email": "user@example.com",
  "fullName": "Jane Doe",
  "avatarUrl": null,
  "timezone": "Asia/Kathmandu",
  "emailVerified": true,
  "createdAt": "2026-01-01T00:00:00.000Z",
  "updatedAt": "2026-03-06T10:00:00.000Z"
}
```

---

## 3. Device Registration (Automatic)

There is **no separate device registration endpoint**. The sync endpoints automatically register the device on first use via the internal `registerDevice()` call. No action is required by the extension beyond these two rules:

1. **Generate a stable `deviceId` once** at install time using `crypto.randomUUID()` and persist it in `chrome.storage.local`. Never regenerate it unless reinstalling.
2. **Pass it on every sync request** — in both the `X-Device-Id` header and the `deviceId` body field. They must match exactly.

> **Previously undocumented constraint:** The first time you call `POST /api/sync` or `POST /api/sync/migrate` with a new `deviceId`, the server looks it up in `syncDevices` — if it doesn't exist it returns `401 Device not registered`. This means you **must call `POST /api/sync/migrate` first** (which calls `registerDevice()` before querying). After the migrate call succeeds, all subsequent incremental syncs will work.

---

## 4. Reading Settings from Server

Fetch all user settings from the server. The extension should call this on startup (after auth) to apply the user's server-side configuration locally — blocked list, time limits, pomodoro settings, and any active focus block.

```
GET /api/settings
Authorization: Bearer <accessToken>
```

**No request body or query parameters.**

**Response `200 OK`**

```json
{
  "preferences": {
    "nightMode": false,
    "viewTimeInBadge": true,
    "inactivityIntervalS": 30,
    "dailyNotificationEnabled": true,
    "dailyNotificationTimeMs": 64800000,
    "allowBlockDeferral": true,
    "showChangelog": false,
    "timezone": "Asia/Kathmandu"
  },
  "notificationMessage": null,
  "blockedDomains": ["reddit.com", "tiktok.com"],
  "timeRestrictions": [
    { "domain": "youtube.com", "limitSeconds": 3600 }
  ],
  "timeNotifications": [
    { "domain": "twitter.com", "thresholdSeconds": 1800, "customMessage": null }
  ],
  "blockDeferrals": [
    { "domain": "reddit.com", "deferredUntil": "2026-03-06T18:00:00.000Z" }
  ],
  "pomodoro": {
    "isEnabled": true,
    "workSeconds": 1500,
    "restSeconds": 300,
    "frequency": 4,
    "soundAfterWork": true,
    "soundAfterRest": false,
    "soundAfterFinish": true
  },
  "activeFocusBlock": {
    "id": "uuid",
    "label": "Deep Work",
    "scheduledStart": "2026-03-06T04:00:00.000Z",
    "scheduledEnd": "2026-03-06T06:00:00.000Z",
    "actualStart": "2026-03-06T04:00:00.000Z",
    "actualEnd": null,
    "blockedDomains": ["twitter.com", "reddit.com"],
    "blockedCategories": ["social"],
    "enabled": true,
    "intentText": "Finish the dashboard redesign"
  },
  "updatedAt": "2026-03-06T06:15:00.000Z"
}
```

| Response Field | Type | Description |
|----------------|------|-------------|
| `preferences` | `object` | All user preference settings |
| `notificationMessage` | `string\|null` | Global notification message override |
| `blockedDomains` | `string[]` | List of blocked domain strings |
| `timeRestrictions` | `{ domain, limitSeconds }[]` | Per-domain daily time limits |
| `timeNotifications` | `{ domain, thresholdSeconds, customMessage }[]` | Alert thresholds |
| `blockDeferrals` | `{ domain, deferredUntil }[]` | Active deferrals |
| `pomodoro` | `object\|null` | Pomodoro timer configuration |
| `activeFocusBlock` | `object\|null` | Currently active focus block (if any), including `intentText` |
| `updatedAt` | `string` | Server UTC timestamp of this response |

> **Use this on startup** to initialize the extension's local block list, time limit enforcement, and active focus block display.

---

## 5. Core Sync (Incremental)

The main sync endpoint. Send this every 5 minutes (or on browser idle) with activity accumulated since the last sync. All arrays are optional — only send what has changed.

```
POST /api/sync
Authorization: Bearer <accessToken>
X-Device-Id: <your-device-uuid>
Content-Type: application/json
```

**Request Body**

```json
{
  "deviceId": "550e8400-e29b-41d4-a716-446655440000",
  "dailyActivity": [...],
  "intervals": [...],
  "pageVisits": [...],
  "settings": { ... }
}
```

| Top-Level Field | Type | Required | Description |
|-----------------|------|----------|-------------|
| `deviceId` | `string` | ✅ | Must match `X-Device-Id` header exactly |
| `dailyActivity` | `DailyActivity[]` | ❌ | Per-domain per-day totals |
| `intervals` | `Interval[]` | ❌ | Raw activity intervals |
| `pageVisits` | `PageVisit[]` | ❌ | Page-level visit data (Phase 3 feature) |
| `settings` | `Settings` | ❌ | User preferences and blocked lists |

**Response `200 OK`**

```json
{
  "ok": true,
  "rowsUpserted": 42,
  "truncated": false,
  "suggestionGenerated": false,
  "serverTime": "2026-03-06T04:16:00.000Z"
}
```

| Field | Type | Notes |
|-------|------|-------|
| `rowsUpserted` | `number` | Total rows written across all tables |
| `truncated` | `boolean` | `true` if any array was truncated. Split your payload and retry the remainder. |
| `suggestionGenerated` | `boolean` | `true` if the AI rule engine generated a suggestion. Only ever `true` when `aiSuggestions` is enabled server-side; otherwise always `false`. |
| `serverTime` | `string` | Server UTC timestamp — use as a sync cursor |

---

## 6. Historical Migration (First-Time Sync)

Call this **once** (the very first sync after install) to backfill all historical data stored in the extension's local storage. This endpoint also **auto-registers the device** and accepts `trackedSites` (aggregate totals) which the incremental sync endpoint does not.

```
POST /api/sync/migrate
Authorization: Bearer <accessToken>
X-Device-Id: <your-device-uuid>
Content-Type: application/json
```

**Request Body**

```json
{
  "deviceId": "550e8400-e29b-41d4-a716-446655440000",
  "dailyActivity": [...],
  "intervals": [...],
  "pageVisits": [...],
  "settings": { ... },
  "trackedSites": [...]
}
```

All fields identical to the [Core Sync](#4-core-sync-incremental) endpoint, plus:

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `trackedSites` | `TrackedSite[]` | ❌ | Aggregate site totals from extension's local DB |

**Response `201 Created`**

```json
{
  "ok": true,
  "rowsUpserted": 1337,
  "serverTime": "2026-03-06T04:16:00.000Z"
}
```

> **Note:** `trackedSites` entries use `ON CONFLICT DO NOTHING` — existing server records are never overwritten. Only truly new domains are inserted.

---

## 7. Field Schemas

### 7.1 `dailyActivity`

Per-domain, per-day totals. This is **upsert** semantics — safe to send the same date/domain again with updated numbers. The backend will replace the previous value.

```json
[
  {
    "domain": "github.com",
    "date": "2026-03-05",
    "timeSeconds": 3472,
    "visitCount": 14
  }
]
```

| Field | Type | Required | Constraints |
|-------|------|----------|-------------|
| `domain` | `string` | ✅ | Lowercase, no `https://`, no trailing slash. See [Domain Format Rules](#9-domain-format-rules). |
| `date` | `string` | ✅ | ISO 8601 date string: `"YYYY-MM-DD"` or datetime. Converted to UTC midnight internally. |
| `timeSeconds` | `integer` | ✅ | Total seconds on domain that day. Must be ≥ 0. |
| `visitCount` | `integer` | ✅ | Total tab focus events that day. Must be ≥ 0. |

**Max rows per request:** 500

---

### 7.2 `intervals`

Raw session intervals. Used for hourly activity heatmaps. Uses `ON CONFLICT DO NOTHING` — duplicates are silently ignored.

```json
[
  {
    "domain": "notion.so",
    "date": "2026-03-05",
    "startedAt": "2026-03-05T09:13:00.000Z",
    "endedAt": "2026-03-05T09:45:22.000Z"
  }
]
```

| Field | Type | Required | Constraints |
|-------|------|----------|-------------|
| `domain` | `string` | ✅ | See [Domain Format Rules](#9-domain-format-rules) |
| `date` | `string` | ✅ | Date of the session (`"YYYY-MM-DD"`) |
| `startedAt` | `string` | ✅ | ISO 8601 UTC datetime with `Z` suffix |
| `endedAt` | `string` | ✅ | ISO 8601 UTC datetime with `Z` suffix. Must be after `startedAt`. |

**Max rows per request:** 2000

---

### 7.3 `pageVisits`

Granular page-level tracking (Phase 3 feature — only active if the server has `pageLevelTracking` enabled). Each entry represents a unique classified page visit.

```json
[
  {
    "domain": "twitter.com",
    "pageCategory": "social",
    "classifierConfidence": 92,
    "timeSeconds": 142,
    "visitedDate": "2026-03-05"
  }
]
```

| Field | Type | Required | Constraints |
|-------|------|----------|-------------|
| `domain` | `string` | ✅ | See [Domain Format Rules](#9-domain-format-rules) |
| `pageCategory` | `string` | ✅ | Classifier output label, e.g. `"social"`, `"work"`, `"news"` |
| `classifierConfidence` | `integer` | ✅ | Confidence score 0–100 |
| `timeSeconds` | `integer` | ✅ | Time spent on this specific page |
| `visitedDate` | `string` | ✅ | ISO 8601 date: `"YYYY-MM-DD"` |

**Max rows per request:** 2000

---

### 7.4 `settings`

All fields are optional. Only include sub-objects you want to update. Omitted sub-objects are not modified.

```json
{
  "preferences": {
    "nightMode": false,
    "viewTimeInBadge": true,
    "inactivityIntervalS": 30,
    "dailyNotificationEnabled": true,
    "dailyNotificationTimeMs": 64800000,
    "allowBlockDeferral": true,
    "showChangelog": false,
    "installDate": "2026-01-01",
    "timezone": "America/New_York"
  },
  "blocked": [
    { "domain": "reddit.com" },
    { "domain": "tiktok.com" }
  ],
  "restrictions": [
    { "domain": "youtube.com", "limitSeconds": 3600 }
  ],
  "notifications": [
    {
      "domain": "twitter.com",
      "thresholdSeconds": 1800,
      "customMessage": "You've hit your Twitter limit!"
    }
  ],
  "deferrals": [
    {
      "domain": "reddit.com",
      "deferredUntil": "2026-03-06T16:00:00.000Z"
    }
  ],
  "pomodoro": {
    "isEnabled": true,
    "workSeconds": 1500,
    "restSeconds": 300,
    "frequency": 4,
    "soundAfterWork": true,
    "soundAfterRest": true,
    "soundAfterFinish": true
  }
}
```

#### `preferences` fields

| Field | Type | Description |
|-------|------|-------------|
| `nightMode` | `boolean` | Dark mode preference |
| `viewTimeInBadge` | `boolean` | Show today's time in extension badge |
| `inactivityIntervalS` | `integer` | Seconds of no input before marking user as idle |
| `dailyNotificationEnabled` | `boolean` | Send a daily summary notification |
| `dailyNotificationTimeMs` | `integer` | Time of day for notification as milliseconds since midnight |
| `allowBlockDeferral` | `boolean` | Allow user to snooze a blocked site |
| `showChangelog` | `boolean` | Show changelog popup on update |
| `installDate` | `string` | `"YYYY-MM-DD"` date when extension was installed |
| `timezone` | `string` | IANA timezone, e.g. `"America/New_York"` |

#### `blocked` — array of `{ domain }`

Completely replaces the user's domain block list on the server. Send the full list every time.

#### `restrictions` — array of `{ domain, limitSeconds }`

Daily time limits per domain. Replaces the full list on each sync.

| Field | Type | Notes |
|-------|------|-------|
| `domain` | `string` | Domain to restrict |
| `limitSeconds` | `integer` | Daily limit in seconds, e.g. `3600` = 1 hour |

#### `notifications` — array of `{ domain, thresholdSeconds, customMessage? }`

Alert thresholds. Replaces the full list on each sync.

| Field | Type | Required |
|-------|------|----------|
| `domain` | `string` | ✅ |
| `thresholdSeconds` | `integer` | ✅ |
| `customMessage` | `string` | ❌ |

#### `deferrals` — array of `{ domain, deferredUntil }`

Temporarily bypass blocks for a domain until a given timestamp. The extension should sync fresh deferrals created by the user immediately.

| Field | Type | Notes |
|-------|------|-------|
| `domain` | `string` | Domain to defer |
| `deferredUntil` | `string` | ISO 8601 UTC datetime, e.g. `"2026-03-06T18:00:00.000Z"` |

#### `pomodoro` fields

| Field | Type | Description |
|-------|------|-------------|
| `isEnabled` | `boolean` | Enable Pomodoro timer |
| `workSeconds` | `integer` | Work phase duration (default: 1500 = 25 min) |
| `restSeconds` | `integer` | Rest phase duration (default: 300 = 5 min) |
| `frequency` | `integer` | Cycles before a long rest |
| `soundAfterWork` | `boolean` | Play sound when work phase ends |
| `soundAfterRest` | `boolean` | Play sound when rest phase ends |
| `soundAfterFinish` | `boolean` | Play sound when all cycles complete |

---

### 7.5 `trackedSites` (migrate only)

Aggregate totals per site, imported from the extension's local historical database. Only use this in the `/api/sync/migrate` endpoint.

```json
[
  {
    "domain": "github.com",
    "faviconUrl": "https://github.com/favicon.ico",
    "totalSeconds": 172800,
    "totalVisits": 340,
    "firstSeen": "2025-01-15T00:00:00.000Z",
    "lastSeen": "2026-03-05T23:59:59.000Z"
  }
]
```

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `domain` | `string` | ✅ | See [Domain Format Rules](#9-domain-format-rules) |
| `faviconUrl` | `string` | ❌ | Full URL to favicon |
| `totalSeconds` | `integer` | ❌ | Lifetime total seconds. Defaults to `0`. |
| `totalVisits` | `integer` | ❌ | Lifetime total visits. Defaults to `0`. |
| `firstSeen` | `string` | ✅ | ISO 8601 UTC datetime |
| `lastSeen` | `string` | ✅ | ISO 8601 UTC datetime |

---

## 8. Rate Limits

| Endpoint Group | Limit | Window | Response on Exceeded |
|----------------|-------|--------|----------------------|
| `POST /api/sync` | 60 req | 1 minute per IP | `429` with `Retry-After` header |
| `POST /api/auth/*` | 20 req | 1 minute per IP | `429` with `Retry-After` header |

When you receive `429`, read the `Retry-After` header (Unix timestamp) and schedule the next request at that time.

```json
{
  "error": "Rate limit exceeded",
  "retryAfter": 1741258920
}
```

---

## 9. Error Responses

All error responses follow this shape:

```json
{
  "error": "Short error message",
  "details": { }
}
```

| Status | Meaning | Action |
|--------|---------|--------|
| `400` | Validation error | Check `details` — fix your payload |
| `401 Unauthorized` | Missing/invalid token | Re-authenticate or refresh token |
| `401 Device not registered` | `X-Device-Id` not in `syncDevices` table | Run `POST /api/sync/migrate` first — it auto-registers the device |
| `401 Device ID mismatch` | Body `deviceId` ≠ `X-Device-Id` header | Ensure they match exactly |
| `403` | Feature disabled (registration, Google auth) | Inform user this feature is not available |
| `409` | Conflict (e.g. email exists) | User already registered |
| `429` | Rate limit | Back off and retry after `retryAfter` |
| `500` | Server error | Log and retry with exponential backoff |

---

## 10. Domain Format Rules

The `domain` field is validated against this regex:

```
/^(?!-)[a-z0-9-]{1,63}(?<!-)(\.(?!-)[a-z0-9-]{1,63}(?<!-))*$/
```

**Rules:**
- Lowercase only — normalize with `.toLowerCase()` before sending.
- No protocol prefix (`https://`, `chrome-extension://`, etc.)
- No path, query string, or fragment
- No trailing slash
- Max 253 characters total
- Subdomains are allowed but should be stripped to apex domain for consistency (e.g. `www.youtube.com` → `youtube.com`)
- Extension pages (`chrome-extension://...`), `localhost`, and raw IP addresses must be **excluded** from all payloads.

**Examples:**

```
✅ github.com
✅ mail.google.com
✅ notion.so
❌ https://github.com
❌ github.com/feed
❌ GITHUB.COM
❌ chrome-extension://abcdef
❌ localhost
❌ 192.168.1.1
```

---

## 11. End-to-End Implementation Guide

This section prescribes the exact sequence of operations a new Chrome extension implementation must follow.

### Step 1 — Install

```js
// Generate and persist device ID once
let { deviceId } = await chrome.storage.local.get('deviceId')
if (!deviceId) {
  deviceId = crypto.randomUUID()
  await chrome.storage.local.set({ deviceId })
}
```

### Step 2 — Account Setup

Direct user to the Tracksy web app to register, OR implement login in a popup:

```
// Email/password:
POST /api/auth/login  →  { email, password }

// OR Google OAuth:
POST /api/auth/google  →  { idToken: <google-id-token>, deviceId }

→ Store: accessToken, accessTokenExpiry (payload.exp * 1000), refreshToken, user.id
```

### Step 3 — Verify Auth & Load Settings

Immediately after login, verify the token and load server-side settings:

```
GET /api/auth/me  →  Confirm token validity, display user profile
GET /api/settings  →  Apply blocked list, time limits, pomodoro config locally
```

### Step 4 — Historical Migration (once, auto-registers device)

Check `chrome.storage.local` for a `migrated` flag. If not set, send all historical data:

```
POST /api/sync/migrate
Authorization: Bearer <accessToken>
X-Device-Id: <deviceId>
{
  deviceId,
  dailyActivity: <all historical daily totals>,
  intervals: <all historical intervals>,
  trackedSites: <all historical site totals>,
  settings: <current extension settings>
}
→ On success: set chrome.storage.local { migrated: true }
```

Split into batches of 500 / 2000 rows if needed. Send sequentially.

### Step 5 — Periodic Incremental Sync (with Settings Refresh)

Set up an alarm every 5 minutes in the service worker:

```js
chrome.alarms.create('sync', { periodInMinutes: 5 })
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== 'sync') return
  await performSync()
})
```

In `performSync()`:

1. **Check token expiry.** If `accessToken` expires in < 2 minutes, call `POST /api/auth/refresh` first and update stored tokens.
2. **Collect pending data** from local buffers.
3. **POST /api/sync** with the buffered data plus current settings (settings only need to be sent when changed — but it's safe to send every time).
4. **On `200 ok: true`**, clear the synced buffers and record `serverTime` as the last sync cursor.
5. **On `truncated: true`**, re-send the remainder in the next sync cycle.
6. **On `401`**, re-authenticate and retry once.
7. **On `429`**, schedule retry at `Retry-After` timestamp.
8. **On `5xx`**, retry with exponential backoff: 30s, 60s, 120s, then stop until next alarm.
9. **Periodically call `GET /api/settings`** (e.g. every 30 minutes) to refresh the local blocked list, time limits, and focus block state in case the user changed settings on the web app.

### Step 6 — Token Refresh Logic

```js
async function getValidAccessToken() {
  const { accessToken, accessTokenExpiry, refreshToken, deviceId } =
    await chrome.storage.local.get(['accessToken', 'accessTokenExpiry', 'refreshToken', 'deviceId'])

  // Refresh if expiring within 2 minutes
  if (Date.now() > accessTokenExpiry - 120_000) {
    const res = await fetch('/api/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken, deviceId })
    })
    if (!res.ok) throw new Error('Session expired — re-login required')
    const { accessToken: newAt, refreshToken: newRt } = await res.json()

    // Decode JWT to get expiry (exp field, in seconds)
    const payload = JSON.parse(atob(newAt.split('.')[1]))
    await chrome.storage.local.set({
      accessToken: newAt,
      refreshToken: newRt,
      accessTokenExpiry: payload.exp * 1000
    })
    return newAt
  }

  return accessToken
}
```

### Step 7 — A Complete Sync Payload Example

```json
POST /api/sync
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
X-Device-Id: 550e8400-e29b-41d4-a716-446655440000
Content-Type: application/json

{
  "deviceId": "550e8400-e29b-41d4-a716-446655440000",
  "dailyActivity": [
    { "domain": "github.com",   "date": "2026-03-06", "timeSeconds": 1820, "visitCount": 9 },
    { "domain": "youtube.com",  "date": "2026-03-06", "timeSeconds": 480,  "visitCount": 3 },
    { "domain": "notion.so",    "date": "2026-03-06", "timeSeconds": 3140, "visitCount": 22 }
  ],
  "intervals": [
    {
      "domain": "github.com",
      "date": "2026-03-06",
      "startedAt": "2026-03-06T03:30:00.000Z",
      "endedAt":   "2026-03-06T03:52:00.000Z"
    }
  ],
  "settings": {
    "preferences": {
      "viewTimeInBadge": true,
      "inactivityIntervalS": 30,
      "timezone": "Asia/Kathmandu"
    },
    "blocked": [
      { "domain": "reddit.com" }
    ],
    "restrictions": [
      { "domain": "youtube.com", "limitSeconds": 3600 }
    ]
  }
}
```

**Response:**

```json
{
  "ok": true,
  "rowsUpserted": 4,
  "truncated": false,
  "suggestionGenerated": false,
  "serverTime": "2026-03-06T04:16:32.145Z"
}
```

---

## 12. Advanced Read-Only Endpoints

These endpoints are not required for the core sync flow but are useful for advanced UI features in the extension popup (e.g. showing goal progress, upcoming focus blocks).

### 12.1 Get Next Upcoming Focus Block

Returns the next scheduled (not yet started) focus block for the user. Returns `null` if none scheduled.

```
GET /api/focus/blocks/next
Authorization: Bearer <accessToken>
```

**Response `200 OK`**

```json
{
  "block": {
    "id": "uuid",
    "label": "Deep Work",
    "scheduledStart": "2026-03-06T14:00:00.000Z",
    "scheduledEnd": "2026-03-06T16:00:00.000Z",
    "actualStart": null,
    "actualEnd": null,
    "recurrence": "daily",
    "blockedDomains": ["twitter.com"],
    "blockedCategories": ["social"],
    "enabled": true
  }
}
```

> `block` is `null` if no upcoming block exists. Returns `403` if focus blocks feature is disabled on the server.

---

### 12.2 List User Goals

Fetch all goals for the authenticated user.

```
GET /api/goals
Authorization: Bearer <accessToken>
```

**Response `200 OK`**

```json
{
  "goals": [
    {
      "id": "uuid",
      "goalType": "daily_limit",
      "scope": "domain",
      "domain": "youtube.com",
      "category": null,
      "targetSeconds": 3600,
      "targetDays": null,
      "label": "Limit YouTube",
      "startsOn": "2026-03-01T00:00:00.000Z",
      "endsOn": "2026-03-31T00:00:00.000Z"
    }
  ]
}
```

> Returns `403` if the goals feature is disabled on the server.

---

### 12.3 Get Goal Progress

Fetch goal progress records for a date range.

```
GET /api/goals/progress?from=YYYY-MM-DD&to=YYYY-MM-DD
Authorization: Bearer <accessToken>
```

| Query Param | Type | Required | Notes |
|-------------|------|----------|-------|
| `from` | `string` | ✅ | Start date, `YYYY-MM-DD` |
| `to` | `string` | ✅ | End date, `YYYY-MM-DD` |

**Response `200 OK`**

```json
{
  "progress": [
    {
      "id": "uuid",
      "goalId": "uuid",
      "date": "2026-03-06T00:00:00.000Z",
      "actualSeconds": 2100,
      "met": false
    }
  ]
}
```

> Both `from` and `to` are required. Returns `400` if either is missing. Returns `403` if goals feature is disabled.
