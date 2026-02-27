# ═══════════════════════════════════════════════════════════════════════════════
# TRACKSY — MASTER BUILD PROMPT  (FINAL)
# Full-Stack Web Application: Dashboard + Sync API + PostgreSQL
# ═══════════════════════════════════════════════════════════════════════════════
#
# HOW TO USE:
#   1. Paste this entire prompt to your AI agent
#   2. Also attach the "Tracksy Data Audit Report" document
#   3. Agent MUST read the audit report IN FULL before writing any code
#   4. Build every file in the Section 12 checklist — no skipping, no stubs
#
# ═══════════════════════════════════════════════════════════════════════════════


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 1 — PROJECT OVERVIEW
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

The application is called TRACKSY.

You are building a full-stack web application that:
  1. Receives browsing activity data synced from the Tracksy Chrome extension
  2. Stores it in a self-hosted PostgreSQL database owned and operated by the user
  3. Provides a web dashboard for analytics visualisation and settings management
  4. Syncs settings changes back to the Chrome extension via a polling API

The Chrome extension already exists and is NOT to be modified. It tracks
browsing data locally in chrome.storage.local across 34 storage keys. Your
sole job is to build the companion web application the extension syncs to.

The attached Tracksy Data Audit Report is your single source of truth for
every data structure, TypeScript interface, chrome.storage.local key name,
and data flow pattern. Read every section before writing a single line of code.

Architecture: ONE Next.js project containing the dashboard UI, all API routes,
and the database connection. No separate backend service. No microservices.
One repo → one deployment → one `bun run dev`.


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 2 — TECH STACK & EXACT PACKAGE VERSIONS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Runtime:      Bun 1.x           (latest stable — replaces Node.js)
Framework:    Next.js 15.x      (App Router, latest stable LTS)
React:        React 19.x        (stable, bundled with Next.js 15)
Language:     TypeScript 5.6.x
Database:     PostgreSQL 16.x   (self-hosted — user provides their own instance)
ORM:          Drizzle ORM 0.38.x + drizzle-kit 0.29.x
DB Driver:    postgres.js 3.x   (the "postgres" npm package)
Validation:   Zod 3.x
JWT:          jose 5.x
Passwords:    bcryptjs 2.x
Styling:      Tailwind CSS 3.x + autoprefixer + postcss
Charts:       Recharts 2.x
IDs:          @paralleldrive/cuid2 2.x

Generate package.json exactly as follows:

```json
{
  "name": "tracksy",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev":         "next dev --turbo",
    "build":       "next build",
    "start":       "next start",
    "db:generate": "drizzle-kit generate",
    "db:migrate":  "bun lib/db/migrate.ts",
    "db:studio":   "drizzle-kit studio",
    "typecheck":   "tsc --noEmit"
  },
  "dependencies": {
    "next":                  "^15.3.0",
    "react":                 "^19.0.0",
    "react-dom":             "^19.0.0",
    "drizzle-orm":           "^0.38.0",
    "postgres":              "^3.4.5",
    "zod":                   "^3.23.8",
    "jose":                  "^5.9.6",
    "bcryptjs":              "^2.4.3",
    "recharts":              "^2.13.3",
    "tailwindcss":           "^3.4.17",
    "autoprefixer":          "^10.4.20",
    "postcss":               "^8.4.49",
    "@paralleldrive/cuid2":  "^2.2.2"
  },
  "devDependencies": {
    "@types/bcryptjs":  "^2.4.6",
    "@types/react":     "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@types/node":      "^22.10.0",
    "drizzle-kit":      "^0.29.0",
    "typescript":       "^5.6.3"
  }
}
```


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 3 — ENVIRONMENT & CONFIGURATION SYSTEM
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

RULE: NOTHING application-specific is hardcoded in source files. Every value
that could vary between environments or deployments — app name, URLs, secrets,
limits, timeouts, feature flags — must come from environment variables read
through lib/config.ts. No file except lib/config.ts may call process.env.

─────────────────────────────────────────────────────────
3A. .env.example  (generate this file exactly)
─────────────────────────────────────────────────────────

```env
# ── Application ───────────────────────────────────────────────────────────────
APP_NAME=Tracksy
APP_URL=http://localhost:3000
NODE_ENV=development

# ── Database (self-hosted PostgreSQL) ─────────────────────────────────────────
DATABASE_URL=postgresql://user:password@localhost:5432/tracksy
DATABASE_POOL_MAX=20
DATABASE_CONNECT_TIMEOUT=10

# ── JWT Authentication ────────────────────────────────────────────────────────
# Generate with: openssl rand -base64 64
JWT_SECRET=replace-this-with-a-long-random-secret
# Duration format: 15m | 1h | 7d | 90d
JWT_ACCESS_EXPIRES=15m
JWT_REFRESH_EXPIRES=90d

# ── Google OAuth ──────────────────────────────────────────────────────────────
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret

# ── Sync Behaviour ────────────────────────────────────────────────────────────
# How often extension flushes batched data (ms) — used for rate limiting logic
SYNC_FLUSH_INTERVAL_MS=8000
# Max rows accepted per sync request per type
SYNC_MAX_DAILY_ROWS=500
SYNC_MAX_INTERVAL_ROWS=2000
SYNC_MAX_MIGRATION_SITES=10000
# How often extension polls for settings changes (ms)
SETTINGS_POLL_INTERVAL_MS=60000

# ── Rate Limiting ─────────────────────────────────────────────────────────────
RATE_LIMIT_SYNC_PER_MINUTE=20
RATE_LIMIT_AUTH_PER_MINUTE=10

# ── Pagination ────────────────────────────────────────────────────────────────
DEFAULT_PAGE_SIZE=50
MAX_PAGE_SIZE=200

# ── CORS ──────────────────────────────────────────────────────────────────────
# Comma-separated list of allowed origins for API requests
CORS_ALLOWED_ORIGINS=chrome-extension://your-extension-id,http://localhost:3000

# ── Feature Flags (true | false) ─────────────────────────────────────────────
# Allow new user registration (false = invite-only mode)
FEATURE_REGISTRATION=true
# Enable Google OAuth sign-in
FEATURE_GOOGLE_AUTH=true
# Require users to verify email before accessing dashboard
FEATURE_EMAIL_VERIFICATION=false
# Enable site categorisation (work / social / entertainment / etc.)
FEATURE_SITE_CATEGORIES=true
# Enable Pomodoro session history tracking
FEATURE_POMODORO_SESSIONS=true
# Enable data export (CSV / JSON download)
FEATURE_DATA_EXPORT=true
```

─────────────────────────────────────────────────────────
3B. lib/config.ts  (implement this file completely)
─────────────────────────────────────────────────────────

```typescript
// lib/config.ts
// Single place where all process.env reads happen.
// Import `config` from here everywhere else — never use process.env directly.

function required(key: string): string {
  const val = process.env[key]
  if (!val) throw new Error(`[config] Required environment variable missing: ${key}`)
  return val
}

function optional(key: string, fallback: string): string {
  return process.env[key] ?? fallback
}

function flag(key: string, fallback = false): boolean {
  const val = process.env[key]
  if (val === undefined) return fallback
  return val === 'true'
}

function num(key: string, fallback: number): number {
  const val = process.env[key]
  if (!val) return fallback
  const n = parseInt(val, 10)
  if (isNaN(n)) throw new Error(`[config] ${key} must be an integer, got: ${val}`)
  return n
}

export const config = {
  app: {
    name:   optional('APP_NAME', 'Tracksy'),
    url:    optional('APP_URL', 'http://localhost:3000'),
    isDev:  optional('NODE_ENV', 'development') === 'development',
    isProd: optional('NODE_ENV', 'development') === 'production',
  },
  db: {
    url:            required('DATABASE_URL'),
    poolMax:        num('DATABASE_POOL_MAX', 20),
    connectTimeout: num('DATABASE_CONNECT_TIMEOUT', 10),
  },
  auth: {
    jwtSecret:      required('JWT_SECRET'),
    accessExpires:  optional('JWT_ACCESS_EXPIRES', '15m'),
    refreshExpires: optional('JWT_REFRESH_EXPIRES', '90d'),
  },
  google: {
    clientId:     optional('GOOGLE_CLIENT_ID', ''),
    clientSecret: optional('GOOGLE_CLIENT_SECRET', ''),
  },
  sync: {
    flushIntervalMs:    num('SYNC_FLUSH_INTERVAL_MS', 8000),
    maxDailyRows:       num('SYNC_MAX_DAILY_ROWS', 500),
    maxIntervalRows:    num('SYNC_MAX_INTERVAL_ROWS', 2000),
    maxMigrationSites:  num('SYNC_MAX_MIGRATION_SITES', 10000),
  },
  settingsPollIntervalMs: num('SETTINGS_POLL_INTERVAL_MS', 60000),
  rateLimit: {
    syncPerMinute: num('RATE_LIMIT_SYNC_PER_MINUTE', 20),
    authPerMinute: num('RATE_LIMIT_AUTH_PER_MINUTE', 10),
  },
  pagination: {
    defaultSize: num('DEFAULT_PAGE_SIZE', 50),
    maxSize:     num('MAX_PAGE_SIZE', 200),
  },
  cors: {
    allowedOrigins: optional('CORS_ALLOWED_ORIGINS', 'http://localhost:3000')
      .split(',').map(s => s.trim()),
  },
  features: {
    registration:        flag('FEATURE_REGISTRATION', true),
    googleAuth:          flag('FEATURE_GOOGLE_AUTH', true),
    emailVerification:   flag('FEATURE_EMAIL_VERIFICATION', false),
    siteCategories:      flag('FEATURE_SITE_CATEGORIES', true),
    pomodoroSessions:    flag('FEATURE_POMODORO_SESSIONS', true),
    dataExport:          flag('FEATURE_DATA_EXPORT', true),
  },
} as const

export type Config = typeof config
```


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 4 — DATABASE SCHEMA (20 TABLES)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

14 tables is NOT sufficient. The correct count is 20 tables across 5 groups.

The additional tables versus 14 are:
  hourly_activity    — pre-aggregated heatmap data (avoids slow EXTRACT queries)
  site_categories    — user-defined domain labels (work / social / etc.)
  pomodoro_sessions  — completed session history (extension deletes this daily)
  extension_metadata — stores all misc extension storage keys (promo flags,
                       review prompts, install metadata) that have no other home
  notification_settings — global notification message + deferral settings,
                          separate from per-domain time_notifications

Use Drizzle ORM. All tables: UUID PKs via defaultRandom(), all timestamps use
withTimezone: true. ON DELETE CASCADE on every user_id FK.

──────────────────────────────────────────────────────────────────────────────
GROUP 1 — AUTH (5 tables)
──────────────────────────────────────────────────────────────────────────────

TABLE: users
  id              uuid         PK, defaultRandom()
  email           text         NOT NULL, UNIQUE
  email_verified  boolean      NOT NULL, default false
  password_hash   text         NULLABLE  ← null for OAuth-only accounts
  full_name       text         NULLABLE
  avatar_url      text         NULLABLE
  timezone        text         NOT NULL, default 'UTC'
  deleted_at      timestamptz  NULLABLE  ← soft delete
  created_at      timestamptz  NOT NULL, defaultNow()
  updated_at      timestamptz  NOT NULL, defaultNow()

TABLE: oauth_accounts
  id               uuid         PK
  user_id          uuid         FK → users ON DELETE CASCADE
  provider         text         NOT NULL  ← "google" (extensible)
  provider_uid     text         NOT NULL  ← Google "sub" value
  access_token     text         NULLABLE
  refresh_token    text         NULLABLE
  token_expires_at timestamptz  NULLABLE
  created_at       timestamptz  NOT NULL, defaultNow()
  updated_at       timestamptz  NOT NULL, defaultNow()
  UNIQUE(provider, provider_uid)
  INDEX(user_id)

TABLE: email_verifications
  id         uuid         PK
  user_id    uuid         FK → users ON DELETE CASCADE
  token      text         NOT NULL, UNIQUE  ← raw 64-byte hex
  expires_at timestamptz  NOT NULL
  used_at    timestamptz  NULLABLE
  created_at timestamptz  NOT NULL, defaultNow()

TABLE: password_resets
  id         uuid         PK
  user_id    uuid         FK → users ON DELETE CASCADE
  token_hash text         NOT NULL, UNIQUE  ← SHA-256 only, never raw
  expires_at timestamptz  NOT NULL
  used_at    timestamptz  NULLABLE
  created_at timestamptz  NOT NULL, defaultNow()

TABLE: refresh_tokens
  id         uuid         PK
  user_id    uuid         FK → users ON DELETE CASCADE
  token_hash text         NOT NULL, UNIQUE  ← SHA-256 only, never raw
  device_id  text         NOT NULL
  expires_at timestamptz  NOT NULL
  last_used  timestamptz  NULLABLE
  revoked_at timestamptz  NULLABLE
  created_at timestamptz  NOT NULL, defaultNow()
  INDEX(user_id)
  INDEX(token_hash)

──────────────────────────────────────────────────────────────────────────────
GROUP 2 — TRACKING (4 tables)
──────────────────────────────────────────────────────────────────────────────

TABLE: tracked_sites
  Purpose: Lifetime totals per user per domain.
  Maps from: tabs[].domain (already clean), tabs[].summaryTime,
             tabs[].counter, tabs[].favicon
  Note: The extension stores both tabs[].url (full) AND tabs[].domain
        (already extracted hostname). Use tabs[].domain directly.

  id            uuid     PK
  user_id       uuid     FK → users ON DELETE CASCADE
  domain        text     NOT NULL  ← cleaned hostname (see cleanDomain rule)
  favicon_url   text     NULLABLE
  total_seconds integer  NOT NULL, default 0
  total_visits  integer  NOT NULL, default 0
  first_seen    date     NULLABLE
  last_seen     date     NULLABLE
  created_at    timestamptz  NOT NULL, defaultNow()
  updated_at    timestamptz  NOT NULL, defaultNow()
  UNIQUE(user_id, domain)
  INDEX(user_id)
  INDEX(user_id, total_seconds DESC)

TABLE: daily_activity
  Purpose: Per-user, per-domain, per-day aggregates. Highest write volume.
  Maps from: tabs[].days[] → TabDay { date, summary, counter }

  id           uuid     PK
  user_id      uuid     FK → users ON DELETE CASCADE
  domain       text     NOT NULL
  date         date     NOT NULL
  time_seconds integer  NOT NULL, default 0
  visit_count  integer  NOT NULL, default 0
  created_at   timestamptz  NOT NULL, defaultNow()
  updated_at   timestamptz  NOT NULL, defaultNow()
  UNIQUE(user_id, domain, date)
  INDEX(user_id, date DESC)
  INDEX(user_id, domain)
  INDEX(user_id, domain, date)

TABLE: activity_intervals
  Purpose: Individual browsing sessions. CRITICAL — extension deletes these
           at midnight daily. This table is the ONLY historical source.
  Maps from: time_interval[].intervals strings "HH:MM:SS-HH:MM:SS"
             time_interval[].domain, time_interval[].day

  id         uuid         PK
  user_id    uuid         FK → users ON DELETE CASCADE
  domain     text         NOT NULL
  date       date         NOT NULL
  started_at time         NOT NULL
  ended_at   time         NULLABLE  ← null = session still open
  created_at timestamptz  NOT NULL, defaultNow()
  INDEX(user_id, date DESC)
  INDEX(user_id, domain)
  INDEX(user_id, date, started_at)

TABLE: hourly_activity
  Purpose: Pre-aggregated hourly data per user/domain/date/hour.
           Populated automatically on every sync. Used by heatmap queries
           instead of expensive EXTRACT(hour FROM started_at) on raw intervals.

  user_id      uuid      FK → users ON DELETE CASCADE  ← part of composite PK
  domain       text      NOT NULL                       ← part of composite PK
  date         date      NOT NULL                       ← part of composite PK
  hour         smallint  NOT NULL  ← 0–23              ← part of composite PK
  time_seconds integer   NOT NULL, default 0
  session_count integer  NOT NULL, default 0
  created_at   timestamptz  NOT NULL, defaultNow()
  updated_at   timestamptz  NOT NULL, defaultNow()
  PRIMARY KEY(user_id, domain, date, hour)
  INDEX(user_id, date)
  INDEX(user_id, date, hour)

──────────────────────────────────────────────────────────────────────────────
GROUP 3 — SETTINGS (8 tables)
──────────────────────────────────────────────────────────────────────────────

TABLE: user_preferences
  Purpose: UI + behaviour settings. One row per user. Maps from 6 chrome keys.
  Maps from: night_mode, view_time_in_badge, inactivity_interval,
             daily_notification, daily-summary-notification-time,
             view_block_deferral, show_changelog, install-date

  user_id                    uuid     PK, FK → users ON DELETE CASCADE
  night_mode                 boolean  NOT NULL, default false
  view_time_in_badge         boolean  NOT NULL, default true
  inactivity_interval_s      integer  NOT NULL, default 30
  daily_notification_enabled boolean  NOT NULL, default true
  daily_notification_time_ms bigint   NOT NULL, default 72000000
  allow_block_deferral       boolean  NOT NULL, default true
  show_changelog             boolean  NOT NULL, default false
  install_date               date     NULLABLE
  timezone                   text     NOT NULL, default 'UTC'
  updated_at                 timestamptz  NOT NULL, defaultNow()

TABLE: notification_settings
  Purpose: Global notification configuration — the notification_message key
           and deferral settings that apply across all domains, not per-domain.
           Separate from time_notifications (per-domain thresholds).
  Maps from: notification_message, view_block_deferral, view_block_deferral_time[]

  user_id              uuid     PK, FK → users ON DELETE CASCADE
  global_message       text     NULLABLE  ← notification_message storage key
  updated_at           timestamptz  NOT NULL, defaultNow()

TABLE: blocked_domains
  Purpose: Domains permanently blocked. Maps from black_list[].

  id         uuid         PK
  user_id    uuid         FK → users ON DELETE CASCADE
  domain     text         NOT NULL
  created_at timestamptz  NOT NULL, defaultNow()
  UNIQUE(user_id, domain)
  INDEX(user_id)

TABLE: time_restrictions
  Purpose: Per-domain daily time limits. Maps from restriction_list[].
  Note: extension uses field name "time" for seconds — DB uses limit_seconds.

  id            uuid         PK
  user_id       uuid         FK → users ON DELETE CASCADE
  domain        text         NOT NULL
  limit_seconds integer      NOT NULL
  created_at    timestamptz  NOT NULL, defaultNow()
  updated_at    timestamptz  NOT NULL, defaultNow()
  UNIQUE(user_id, domain)
  INDEX(user_id)

TABLE: time_notifications
  Purpose: Per-domain alert thresholds. Maps from notification_list[].
  Note: extension uses field name "time" for seconds — DB uses threshold_seconds.

  id                uuid         PK
  user_id           uuid         FK → users ON DELETE CASCADE
  domain            text         NOT NULL
  threshold_seconds integer      NOT NULL
  custom_message    text         NULLABLE
  created_at        timestamptz  NOT NULL, defaultNow()
  UNIQUE(user_id, domain)
  INDEX(user_id)

TABLE: block_deferrals
  Purpose: Active temporary deferrals. Maps from view_block_deferral_time[].
  Note: extension Deffering interface has { domain: string, time: number }
        where time is a Unix timestamp (ms). Store as timestamptz.

  id             uuid         PK
  user_id        uuid         FK → users ON DELETE CASCADE
  domain         text         NOT NULL
  deferred_until timestamptz  NOT NULL
  created_at     timestamptz  NOT NULL, defaultNow()
  UNIQUE(user_id, domain)
  INDEX(user_id)

TABLE: pomodoro_settings
  Purpose: Pomodoro config. One row per user. Maps from all pomodoro-* keys.
  Maps from: is-pomodoro-enabled, pomodoro-start-time, pomodoro-interval-work,
             pomodoro-interval-rest, pomodoro-frequency, pomodoro-audio-after-work,
             pomodoro-audio-after-rest, pomodoro-audio-after-finished

  user_id               uuid         PK, FK → users ON DELETE CASCADE
  is_enabled            boolean      NOT NULL, default false
  work_seconds          integer      NOT NULL, default 1500
  rest_seconds          integer      NOT NULL, default 300
  frequency             integer      NOT NULL, default 3
  sound_after_work      text         NOT NULL, default 'Sound 3'
  sound_after_rest      text         NOT NULL, default 'Sound 8'
  sound_after_finish    text         NOT NULL, default 'Sound 10'
  current_session_start timestamptz  NULLABLE  ← pomodoro-start-time
  updated_at            timestamptz  NOT NULL, defaultNow()

TABLE: site_categories
  Purpose: User-defined category labels per domain.
           Enables productive vs unproductive classification.
           Not in extension — webapp-only feature.
           Gated by FEATURE_SITE_CATEGORIES.

  user_id    uuid         FK → users ON DELETE CASCADE  ← composite PK
  domain     text         NOT NULL                       ← composite PK
  category   text         NOT NULL
             CHECK(category IN ('work','social','news','entertainment',
                                'shopping','health','other'))
  created_at timestamptz  NOT NULL, defaultNow()
  updated_at timestamptz  NOT NULL, defaultNow()
  PRIMARY KEY(user_id, domain)
  INDEX(user_id)
  INDEX(user_id, category)

──────────────────────────────────────────────────────────────────────────────
GROUP 4 — ANALYTICS (2 tables)
──────────────────────────────────────────────────────────────────────────────

TABLE: pomodoro_sessions
  Purpose: Historical record of each completed/abandoned Pomodoro session.
           The extension does not persist session history — this table is
           the only permanent store for focus session data.
           Gated by FEATURE_POMODORO_SESSIONS.

  id                uuid         PK
  user_id           uuid         FK → users ON DELETE CASCADE
  started_at        timestamptz  NOT NULL
  ended_at          timestamptz  NULLABLE  ← null = in-progress
  cycles_completed  integer      NOT NULL, default 0
  cycles_target     integer      NOT NULL
  work_seconds      integer      NOT NULL  ← snapshot of config at session start
  rest_seconds      integer      NOT NULL
  status            text         NOT NULL, default 'in_progress'
                    CHECK(status IN ('in_progress','completed','abandoned'))
  created_at        timestamptz  NOT NULL, defaultNow()
  INDEX(user_id)
  INDEX(user_id, started_at DESC)

TABLE: extension_metadata
  Purpose: Stores all miscellaneous chrome.storage.local keys that don't map
           cleanly to other tables — promotional flags, review prompt state,
           and any future extension metadata. One row per user, JSON columns.
  Maps from: install-date (duplicate of user_preferences.install_date — keep
             both), review_date, review_prompt_at,
             promo-clear-youtube-on-limits, promo-clear-youtube-on-block,
             promo-clear-youtube-date, promo-clear-youtube-prompt-at

  user_id            uuid         PK, FK → users ON DELETE CASCADE
  review_date        date         NULLABLE  ← review_date
  review_prompt_at   text         NULLABLE  ← review_prompt_at (condition string)
  promo_flags        jsonb        NOT NULL, default '{}'
                     ← stores all promo-* keys as { key: value } JSON object
  raw_metadata       jsonb        NOT NULL, default '{}'
                     ← escape hatch: any unrecognised future keys go here
  updated_at         timestamptz  NOT NULL, defaultNow()

──────────────────────────────────────────────────────────────────────────────
GROUP 5 — SYNC (2 tables)
──────────────────────────────────────────────────────────────────────────────

TABLE: sync_devices
  Purpose: Registers each extension install as a named device.
           device_id is generated once by the extension and stored in
           chrome.storage.local under key "wt_device_id".

  id          uuid         PK
  user_id     uuid         FK → users ON DELETE CASCADE
  device_id   text         NOT NULL
  device_name text         NULLABLE
  user_agent  text         NULLABLE
  last_seen   timestamptz  NOT NULL, defaultNow()
  created_at  timestamptz  NOT NULL, defaultNow()
  UNIQUE(user_id, device_id)
  INDEX(user_id)

TABLE: sync_log
  Purpose: Audit trail of every sync call. Prune rows > 30 days old.

  id            uuid         PK
  user_id       uuid         FK → users ON DELETE CASCADE
  device_id     text         NOT NULL
  synced_at     timestamptz  NOT NULL, defaultNow()
  status        text         NOT NULL, default 'success'
                CHECK(status IN ('success','partial','failed'))
  rows_upserted integer      NULLABLE
  payload_bytes integer      NULLABLE
  error_message text         NULLABLE
  INDEX(user_id, synced_at DESC)
  INDEX(user_id, device_id)

──────────────────────────────────────────────────────────────────────────────
TABLE SUMMARY — 20 TABLES
──────────────────────────────────────────────────────────────────────────────

  Auth (5):       users, oauth_accounts, email_verifications,
                  password_resets, refresh_tokens

  Tracking (4):   tracked_sites, daily_activity, activity_intervals,
                  hourly_activity

  Settings (8):   user_preferences, notification_settings, blocked_domains,
                  time_restrictions, time_notifications, block_deferrals,
                  pomodoro_settings, site_categories

  Analytics (2):  pomodoro_sessions, extension_metadata

  Sync (2):       sync_devices, sync_log


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 5 — AUTHENTICATION DESIGN
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Token Strategy
  Access JWT    — 15 min (config.auth.accessExpires), HS256
                  Payload: { sub: userId, email, iat, exp }
                  Storage: IN MEMORY ONLY. Never written to any storage.
  Refresh token — 90 day (config.auth.refreshExpires)
                  Raw value: 64 random bytes as hex (128 chars)
                  DB:        SHA-256 hash only — raw token NEVER in DB
                  Extension: chrome.storage.local["wt_refresh_token"]
                  Web:       httpOnly cookie "rt"

Registration Flow (email/password)
  1. Validate body with Zod
  2. Check FEATURE_REGISTRATION flag
  3. Assert email uniqueness
  4. bcrypt.hash(password, 12)
  5. INSERT users
  6. INSERT user_preferences (defaults)
  7. INSERT pomodoro_settings (defaults)
  8. INSERT notification_settings (defaults)
  9. INSERT extension_metadata (defaults)
  10. If FEATURE_EMAIL_VERIFICATION: generate token, INSERT email_verifications
  11. Issue access JWT + refresh token pair
  12. Return { user, accessToken, refreshToken, emailVerified }

Google OAuth Flow
  1. Check FEATURE_GOOGLE_AUTH flag
  2. verifyGoogleToken(idToken) via Google JWKS
  3. Lookup oauth_accounts(provider='google', provider_uid=sub)
  4a. Found → load user → issue tokens
  4b. Not found → check email exists → link OR create user
      → INSERT oauth_accounts, INSERT default settings rows
  5. Return { user, accessToken, refreshToken }

Token Refresh
  1. SHA-256 hash the raw token from request body / cookie
  2. Query refresh_tokens by hash
  3. Validate: exists, not revoked, not expired, device_id matches
  4. Rotate: mark old revoked, issue new pair
  5. Return { accessToken, refreshToken }

requireAuth() — lib/auth/middleware.ts
  Reads Authorization: Bearer <token>
  Calls verifyAccessToken(token) → { userId, email }
  Throws 401 on any failure


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 6 — API ROUTES — FULL SPECIFICATION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

All routes: Next.js App Router route.ts files. Return NextResponse.json().
Protected routes: call requireAuth() before any DB work.
Validation: Zod on every request body. Return 422 + { error, issues[] } on failure.
Errors: 401 auth, 403 feature-gated, 404 not found, 409 conflict, 422 validation,
        500 unexpected.

─────────────────────────────────────────
/api/auth/*
─────────────────────────────────────────

POST /api/auth/register
  Body:    { email, password, fullName? }
  Header:  X-Device-Id (optional — used as device_id for initial refresh token)
  Returns: { user: {id, email, fullName}, accessToken, refreshToken, emailVerified }
  Status:  201, 409 if email taken, 403 if FEATURE_REGISTRATION=false

POST /api/auth/login
  Body:    { email, password }
  Header:  X-Device-Id
  Returns: { user, accessToken, refreshToken, emailVerified }
  Status:  200, 401 wrong credentials

POST /api/auth/google
  Body:    { idToken: string, deviceId: string }
  Returns: { user, accessToken, refreshToken }
  Status:  200 or 201, 403 if FEATURE_GOOGLE_AUTH=false, 401 bad token

POST /api/auth/refresh
  Body:    { refreshToken: string, deviceId: string }
    OR     reads "rt" httpOnly cookie + X-Device-Id header
  Returns: { accessToken, refreshToken }
  Status:  200, 401 invalid/expired/revoked

POST /api/auth/logout  [auth required]
  Body:    { refreshToken: string }
  Action:  SET revoked_at = now() on matching refresh token
  Returns: { ok: true }

GET /api/auth/me  [auth required]
  Returns: { user: {id, email, fullName, avatarUrl, emailVerified, timezone} }

─────────────────────────────────────────
/api/sync/*  [all require auth + X-Device-Id]
─────────────────────────────────────────

POST /api/sync
  Purpose:  Batched real-time sync. Called by extension every 8 seconds.
  Body:
    {
      deviceId: string,

      dailyActivity?: Array<{
        domain:      string,      // may be full URL or hostname — cleanDomain() applied
        date:        string,      // "YYYY-MM-DD"
        timeSeconds: number,
        visitCount:  number
      }>,

      intervals?: Array<{
        domain:    string,
        date:      string,        // "YYYY-MM-DD"
        startedAt: string,        // "HH:MM:SS"
        endedAt:   string | null
      }>,

      settings?: {
        preferences?: {
          nightMode?:                 boolean,
          viewTimeInBadge?:           boolean,
          inactivityIntervalS?:       number,
          dailyNotificationEnabled?:  boolean,
          dailyNotificationTimeMs?:   number,
          allowBlockDeferral?:        boolean,
          showChangelog?:             boolean,
          installDate?:               string
        },
        notificationMessage?: string,         // maps to notification_settings.global_message
        blockedDomains?:      string[],        // full replace
        timeRestrictions?:    Array<{ domain: string, limitSeconds: number }>,
        timeNotifications?:   Array<{ domain: string, thresholdSeconds: number,
                                       customMessage?: string }>,
        blockDeferrals?:      Array<{ domain: string, deferredUntil: string }>,
        pomodoro?: {
          isEnabled?:        boolean,
          workSeconds?:      number,
          restSeconds?:      number,
          frequency?:        number,
          soundAfterWork?:   string,
          soundAfterRest?:   string,
          soundAfterFinish?: string
        },
        metadata?: {
          reviewDate?:                   string,
          reviewPromptAt?:               string,
          promoFlags?:                   Record<string, unknown>
        }
      }
    }

  Actions (execute in this order):
    1. registerDevice()           → upsert sync_devices, update last_seen
    2. upsertDailyActivity()      → bulk UPSERT with GREATEST()
    3. updateTrackedSitesTotals() → recalculate tracked_sites from daily_activity
    4. insertIntervals()          → bulk INSERT activity_intervals
    5. upsertHourlyActivity()     → aggregate new intervals into hourly_activity
    6. syncSettings()             → if present, upsert all settings tables
    7. writeSyncLog()             → INSERT sync_log

  Enforce: config.sync.maxDailyRows and config.sync.maxIntervalRows limits
  Returns: { ok: true, rowsUpserted: number, serverTime: string }

POST /api/sync/migrate
  Purpose:  One-time idempotent migration of all local data on first login.
            Safe to run multiple times. All inserts use ON CONFLICT DO NOTHING
            or DO UPDATE.
  Body:     All fields from /api/sync PLUS:
    trackedSites?: Array<{
      domain:       string,
      faviconUrl?:  string,
      totalSeconds: number,
      totalVisits:  number,
      firstSeen?:   string,
      lastSeen?:    string
    }>
  Actions:  All of /api/sync actions PLUS upsertTrackedSites() for lifetime totals
  Returns:  { ok: true, rowsUpserted: number, serverTime: string }
  Status:   201

─────────────────────────────────────────
/api/settings/*  [all require auth]
─────────────────────────────────────────

GET /api/settings
  Purpose:  Extension polls this every 60s. Returns all settings in one call.
  Returns:
    {
      preferences:        { ...user_preferences columns },
      notificationMessage: string | null,
      blockedDomains:     string[],
      timeRestrictions:   Array<{ domain, limitSeconds }>,
      timeNotifications:  Array<{ domain, thresholdSeconds, customMessage }>,
      blockDeferrals:     Array<{ domain, deferredUntil }>,
      pomodoro:           { ...pomodoro_settings columns },
      updatedAt:          string   ← ISO timestamp of most recent change
    }
  Note: Extension caches updatedAt locally ("wt_settings_ts"). Only applies
        updates when the returned updatedAt is newer.

PUT /api/settings/preferences
  Body:    Partial<user_preferences columns>
  Action:  UPSERT user_preferences
  Returns: { ok: true, updatedAt: string }

PUT /api/settings/blocked
  Body:    { domains: string[] }
  Action:  DELETE all user's blocked_domains, INSERT new list
  Returns: { ok: true, count: number }

PUT /api/settings/limits
  Body:    { restrictions: Array<{ domain, limitSeconds }> }
  Action:  Replace all time_restrictions for user
  Returns: { ok: true, count: number }

PUT /api/settings/notifications
  Body:    { notifications: Array<{ domain, thresholdSeconds, customMessage? }>,
             globalMessage?: string }
  Action:  Replace time_notifications, update notification_settings.global_message
  Returns: { ok: true }

PUT /api/settings/deferrals
  Body:    { deferrals: Array<{ domain, deferredUntil: string }> }
  Action:  Replace all block_deferrals for user
  Returns: { ok: true }

PUT /api/settings/pomodoro
  Body:    Partial<pomodoro_settings columns>
  Action:  UPSERT pomodoro_settings
  Returns: { ok: true, updatedAt: string }

─────────────────────────────────────────
/api/stats/*  [all require auth, read-only]
─────────────────────────────────────────

GET /api/stats/summary?from=YYYY-MM-DD&to=YYYY-MM-DD
  Returns:
    {
      totalSeconds: number,
      totalVisits:  number,
      uniqueSites:  number,
      dailyTotals:  Array<{ date, totalSeconds, totalVisits, siteCount }>,
      topSites:     Array<{ domain, faviconUrl, totalSeconds, totalVisits,
                            activeDays, avgSessionSeconds, category? }>
    }

GET /api/stats/heatmap?from=YYYY-MM-DD&to=YYYY-MM-DD
  Queries: hourly_activity (pre-aggregated — do NOT query activity_intervals)
  Returns: { rows: Array<{ date, hour, totalSeconds, sessionCount }> }

GET /api/stats/sites?page=1&limit=50&sort=time|visits|name&q=
  Returns:
    {
      sites: Array<{ domain, faviconUrl, totalSeconds, totalVisits,
                     firstSeen, lastSeen, category? }>,
      total: number, page: number, pages: number
    }

GET /api/stats/domain/:domain?from=YYYY-MM-DD&to=YYYY-MM-DD
  Returns:
    {
      domain:    string,
      lifetime:  { totalSeconds, totalVisits, firstSeen, lastSeen },
      category:  string | null,
      daily:     Array<{ date, timeSeconds, visitCount }>,
      intervals: Array<{ date, startedAt, endedAt }>
    }

GET /api/stats/compare?from=&to=&prevFrom=&prevTo=
  Returns:
    {
      current:  { totalSeconds, topDomains: Array<{domain, seconds}> },
      previous: { totalSeconds, topDomains: Array<{domain, seconds}> },
      delta:    { seconds: number, percent: number }
    }

GET /api/stats/devices
  Returns: Array<{ id, deviceId, deviceName, userAgent, lastSeen, createdAt }>

DELETE /api/stats/devices/:deviceId  [auth required]
  Action:  Revoke refresh_tokens for device, delete sync_devices row
  Returns: { ok: true }

GET /api/stats/export?from=&to=&format=csv|json
  Gated by: config.features.dataExport (403 if false)
  Returns:  Downloadable file

DELETE /api/stats/data  [auth required]
  Action:  Delete tracked_sites, daily_activity, activity_intervals,
           hourly_activity, pomodoro_sessions for user. Preserve auth + settings.
  Returns: { ok: true, deletedRows: number }

─────────────────────────────────────────
/api/categories/*  [require auth, gated by FEATURE_SITE_CATEGORIES]
─────────────────────────────────────────

GET    /api/categories               → Array<{ domain, category }>
PUT    /api/categories/:domain       Body: { category }  → { ok: true }
DELETE /api/categories/:domain                           → { ok: true }

─────────────────────────────────────────
/api/pomodoro/*  [require auth, gated by FEATURE_POMODORO_SESSIONS]
─────────────────────────────────────────

POST   /api/pomodoro/sessions
  Body:    { startedAt, cyclesTarget, workSeconds, restSeconds }
  Returns: { id, ...session }

PATCH  /api/pomodoro/sessions/:id
  Body:    { endedAt?, cyclesCompleted?, status }
  Returns: { ok: true }

GET    /api/pomodoro/sessions?from=&to=
  Returns: Array<session> with totals

─────────────────────────────────────────
/api/account/*  [all require auth]
─────────────────────────────────────────

PATCH  /api/account/profile
  Body:    { fullName?, avatarUrl?, timezone? }
  Returns: { ok: true, user }

PATCH  /api/account/password
  Body:    { currentPassword, newPassword }
  Returns: { ok: true }

DELETE /api/account
  Body:    { password }  (confirmation)
  Action:  Soft-delete (set deleted_at), revoke all refresh tokens
  Returns: { ok: true }


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 7 — SYNC LOGIC — NON-NEGOTIABLE RULES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Violating these rules causes permanent data corruption.

RULE 1 — ALWAYS UPSERT TRACKING DATA
  Never blind-INSERT daily_activity or tracked_sites.
  The extension retries failures — duplicate payloads are expected and normal.
  Every insert to these tables must use ON CONFLICT DO UPDATE.

RULE 2 — GREATEST() FOR ALL TIME AND VISIT COUNTS
  Use the sql`` template tag (Drizzle does not support GREATEST() natively):
  ```typescript
  import { sql } from 'drizzle-orm'

  await db.insert(dailyActivity).values(rows).onConflictDoUpdate({
    target: [dailyActivity.userId, dailyActivity.domain, dailyActivity.date],
    set: {
      timeSeconds: sql`GREATEST(${dailyActivity.timeSeconds}, EXCLUDED.time_seconds)`,
      visitCount:  sql`GREATEST(${dailyActivity.visitCount},  EXCLUDED.visit_count)`,
      updatedAt:   sql`now()`,
    },
  })
  ```
  This prevents a slow/offline device from reducing values when it catches up.

RULE 3 — cleanDomain() ON EVERY DOMAIN VALUE BEFORE DB INSERT
  The extension stores both tabs[].url (full URL) and tabs[].domain (clean
  hostname). Always apply cleanDomain() anyway as a safety net:
  ```typescript
  // lib/utils/domain.ts
  export function cleanDomain(raw: string): string {
    try {
      const url = raw.startsWith('http') ? new URL(raw) : new URL('https://' + raw)
      return url.hostname.replace(/^www\./i, '').toLowerCase()
    } catch {
      return raw.split('/')[0]!.split('?')[0]!.split('#')[0]!.toLowerCase()
    }
  }
  ```

RULE 4 — SETTINGS USE REPLACE STRATEGY (NOT MERGE)
  For blocked_domains, time_restrictions, time_notifications, block_deferrals:
    DELETE FROM table WHERE user_id = $userId
    INSERT new rows
  The extension sends the full current list. Do not attempt diffing.
  For user_preferences, pomodoro_settings, notification_settings: UPSERT.

RULE 5 — INTERVALS ARE APPEND-ONLY
  Always INSERT into activity_intervals. Never upsert.
  Duplicate intervals from retries are acceptable (negligible impact on totals).

RULE 6 — POPULATE hourly_activity ON EVERY SYNC
  After inserting intervals, recompute hourly buckets for affected dates:
  ```sql
  INSERT INTO hourly_activity
    (user_id, domain, date, hour, time_seconds, session_count)
  SELECT
    user_id,
    domain,
    date,
    EXTRACT(hour FROM started_at)::smallint AS hour,
    SUM(EXTRACT(EPOCH FROM
      (COALESCE(ended_at, started_at) - started_at)
    ))::int AS time_seconds,
    COUNT(*)::int AS session_count
  FROM activity_intervals
  WHERE user_id = $1 AND date = ANY($2)
  GROUP BY user_id, domain, date,
           EXTRACT(hour FROM started_at)
  ON CONFLICT (user_id, domain, date, hour) DO UPDATE SET
    time_seconds  = EXCLUDED.time_seconds,
    session_count = EXCLUDED.session_count,
    updated_at    = now()
  ```

RULE 7 — MIGRATION IS IDEMPOTENT
  POST /api/sync/migrate must be safe to call multiple times.
  Use ON CONFLICT DO NOTHING for tracked_sites lifetime totals on migration
  (since GREATEST() handles re-sync from /api/sync — migration only runs once).

RULE 8 — EXTENSION BUFFERS IN MEMORY
  The extension accumulates ticks in memory every 1 second.
  Flushes to API every 8 seconds (config.sync.flushIntervalMs).
  On flush failure: restore snapshot into pending buffer, retry next tick.
  No tick data is ever lost due to network failure.


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 8 — PROJECT FILE STRUCTURE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

```
tracksy/
├─ app/
│   ├─ layout.tsx                               ← root layout, fonts, providers
│   ├─ globals.css
│   ├─ (auth)/
│   │   ├─ login/page.tsx
│   │   └─ register/page.tsx
│   ├─ (dashboard)/
│   │   ├─ layout.tsx                           ← sidebar + topbar shell
│   │   ├─ dashboard/page.tsx                   ← today's overview
│   │   ├─ analytics/page.tsx                   ← charts, heatmap, comparisons
│   │   ├─ sites/
│   │   │   ├─ page.tsx                         ← all sites, search, sort
│   │   │   └─ [domain]/page.tsx                ← per-site drill-down
│   │   ├─ settings/
│   │   │   ├─ layout.tsx                       ← settings sub-navigation
│   │   │   ├─ preferences/page.tsx             ← UI + behaviour prefs
│   │   │   ├─ blocked/page.tsx                 ← blacklist management
│   │   │   ├─ limits/page.tsx                  ← time restrictions
│   │   │   ├─ notifications/page.tsx           ← alert thresholds
│   │   │   └─ pomodoro/page.tsx                ← pomodoro configuration
│   │   └─ account/page.tsx                     ← profile, devices, danger zone
│   └─ api/
│       ├─ auth/
│       │   ├─ register/route.ts
│       │   ├─ login/route.ts
│       │   ├─ google/route.ts
│       │   ├─ refresh/route.ts
│       │   ├─ logout/route.ts
│       │   └─ me/route.ts
│       ├─ sync/
│       │   ├─ route.ts                         ← POST real-time sync
│       │   └─ migrate/route.ts                 ← POST one-time migration
│       ├─ settings/
│       │   ├─ route.ts                         ← GET all settings (extension polls)
│       │   ├─ preferences/route.ts
│       │   ├─ blocked/route.ts
│       │   ├─ limits/route.ts
│       │   ├─ notifications/route.ts
│       │   ├─ deferrals/route.ts
│       │   └─ pomodoro/route.ts
│       ├─ stats/
│       │   ├─ summary/route.ts
│       │   ├─ heatmap/route.ts
│       │   ├─ sites/route.ts
│       │   ├─ domain/[domain]/route.ts
│       │   ├─ compare/route.ts
│       │   ├─ devices/route.ts
│       │   ├─ devices/[deviceId]/route.ts
│       │   ├─ export/route.ts
│       │   └─ data/route.ts
│       ├─ categories/
│       │   ├─ route.ts
│       │   └─ [domain]/route.ts
│       ├─ pomodoro/sessions/
│       │   ├─ route.ts
│       │   └─ [id]/route.ts
│       └─ account/
│           ├─ profile/route.ts
│           ├─ password/route.ts
│           └─ route.ts
├─ components/
│   ├─ charts/
│   │   ├─ ActivityHeatmap.tsx
│   │   ├─ DailyBarChart.tsx
│   │   ├─ TrendLineChart.tsx
│   │   ├─ TopSitesPie.tsx
│   │   └─ ComparisonCard.tsx
│   ├─ dashboard/
│   │   ├─ StatCard.tsx
│   │   ├─ TopSitesList.tsx
│   │   ├─ TodaySummary.tsx
│   │   └─ PomodoroWidget.tsx
│   ├─ settings/
│   │   ├─ DomainInput.tsx
│   │   ├─ BlockedList.tsx
│   │   ├─ TimeLimitRow.tsx
│   │   ├─ SyncStatusBadge.tsx
│   │   └─ CategorySelect.tsx
│   ├─ layout/
│   │   ├─ Sidebar.tsx
│   │   ├─ Topbar.tsx
│   │   └─ DateRangePicker.tsx
│   └─ ui/
│       ├─ Button.tsx
│       ├─ Input.tsx
│       ├─ Card.tsx
│       ├─ Badge.tsx
│       ├─ Modal.tsx
│       ├─ Table.tsx
│       └─ Toast.tsx
├─ lib/
│   ├─ config.ts                                ← ALL env vars (Section 3)
│   ├─ db/
│   │   ├─ schema.ts                            ← all 20 tables + relations
│   │   ├─ client.ts                            ← Drizzle + postgres.js pool
│   │   └─ migrate.ts                           ← migration runner
│   ├─ auth/
│   │   ├─ jwt.ts                               ← sign, verify, refresh, Google
│   │   └─ middleware.ts                        ← requireAuth()
│   ├─ sync/
│   │   └─ upsert.ts                            ← all upsert/sync functions
│   ├─ validators/
│   │   └─ index.ts                             ← all Zod schemas
│   └─ utils/
│       ├─ domain.ts                            ← cleanDomain()
│       └─ time.ts                              ← formatDuration(), UTC helpers
├─ extension-sync-service.ts                    ← drop into extension src/
├─ drizzle.config.ts
├─ next.config.ts
├─ tailwind.config.ts
├─ tsconfig.json
├─ package.json
├─ .env.example
└─ README.md
```


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 9 — DASHBOARD UI — PAGE BY PAGE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Dark-mode-first. Dark background (gray-950), subtle borders (gray-800),
accent color blue-500. Use Tailwind CSS. React Server Components for data
fetching; "use client" only for charts, forms, interactive components.
App name rendered as config.app.name everywhere (never hardcoded "Tracksy").

Layout Shell  app/(dashboard)/layout.tsx
  Sidebar (fixed 240px):
    - Logo + config.app.name at top
    - Nav: Dashboard, Analytics, Sites, Settings ▸, Account
    - Settings expands to: Preferences, Blocked Sites, Time Limits,
                           Notifications, Pomodoro
    - Bottom: user avatar, email, Logout
  Topbar:
    - Page title (dynamic per route)
    - Global date range picker: Last 7d / Last 30d / Last 90d / Custom
    - Last synced indicator: "Synced 2 min ago"

/dashboard — Today's Overview
  Data: GET /api/stats/summary (today)
  Row 1 — 4 StatCards: Total Time, Sites Visited, Sessions, vs Yesterday (%)
  Row 2 — Left 60%: Top 5 Sites (favicon, domain, time bar, duration, visits)
           Right 40%: Hourly Bar Chart (0–23)
  Row 3 — Pomodoro Widget (if pomodoro is_enabled):
    Progress ring, current session status, cycles today, Start/Stop button

/analytics — Deep Analytics
  Data: summary, heatmap, compare endpoints
  - Daily time bar chart (full width, colour by top domain)
  - Hourly heatmap grid: dates × hours (0–23), intensity = seconds,
    hover tooltip: "14:00–15:00: 42 min 3 sessions"
  - Top sites table: domain, total time, visits, avg session, trend arrow
  - Period comparison card: this period vs prev period, delta %

/sites — All Tracked Sites
  Data: GET /api/stats/sites (paginated, searchable, sortable)
  Table columns: favicon, domain, total time, visits, avg session,
                 first seen, last seen, category badge, View link
  Search bar, sort by Time / Visits / Name, pagination

/sites/[domain] — Per-Site Drill-Down
  Data: GET /api/stats/domain/:domain
  - Lifetime stats header (total time, visits, first/last seen)
  - Category selector (if FEATURE_SITE_CATEGORIES)
  - Daily time bar chart scoped to domain
  - Session intervals list for selected date
  - Daily breakdown table

/settings/preferences
  Form: night mode, badge time, inactivity timeout, daily notification toggle
        + time picker, allow block deferral, timezone selector
  Save → PUT /api/settings/preferences
  Show SyncStatusBadge

/settings/blocked
  Domain input + Add button, list with per-row Remove button
  Save → PUT /api/settings/blocked
  SyncStatusBadge: "Changes propagate within 60 seconds"

/settings/limits
  Table: domain, daily limit (editable), remove button
  Add row: domain + minutes/hours picker
  Save → PUT /api/settings/limits

/settings/notifications
  Table: domain, threshold, custom message, remove button
  Global notification message field (maps to notification_settings.global_message)
  Save → PUT /api/settings/notifications

/settings/pomodoro
  Enable/disable toggle
  Work duration slider (1–120 min)
  Rest duration slider (1–30 min)
  Cycles count input (1–10)
  Sound selectors: Sound 1–10 for each of work/rest/finish
  Save → PUT /api/settings/pomodoro

/account
  1. Profile: name, email (read-only), timezone selector
  2. Password: current + new (hidden for OAuth-only users)
  3. Connected Devices: table with deviceName, userAgent, lastSeen, Revoke button
  4. Data Export (if FEATURE_DATA_EXPORT): date range + CSV/JSON download
  5. Danger Zone: "Delete all tracking data" + "Delete account" (pw confirmation)


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 10 — EXTENSION SYNC SERVICE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Generate extension-sync-service.ts as a standalone TypeScript file with ZERO
npm dependencies. Uses only chrome.* APIs and standard browser globals.
The user drops this file into the existing extension's src/ directory.

File header (always include):
```typescript
/**
 * extension-sync-service.ts — Tracksy Cloud Sync Layer
 *
 * Drop into the extension's src/ directory.
 * Set API_BASE below to your deployed Tracksy app URL before building.
 *
 * Integration (in src/background.ts):
 *   import { initSync, stopSync, saveTokens, recordTick,
 *            recordVisit, recordInterval, markSettingsChanged } from './sync-service'
 *
 *   // After login:
 *   await saveTokens(accessToken, refreshToken)
 *   await initSync()
 *
 *   // In trackTime() every second:
 *   recordTick(domain, todayDateString())
 *
 *   // On domain change:
 *   recordVisit(newDomain, date)
 *   recordInterval(prevDomain, date, intervalStart, intervalEnd)
 *
 *   // In storage.onChanged listener:
 *   markSettingsChanged()
 *
 *   // On logout:
 *   await stopSync()
 */

// ▶ SET THIS before building the extension
const API_BASE = 'https://your-tracksy-app.example.com'
```

Chrome storage keys the service uses (never change these):
  "wt_refresh_token"  — raw refresh token (persisted)
  "wt_device_id"      — stable UUID generated once per install
  "wt_migrated"       — boolean, set true after successful migration
  "wt_settings_ts"    — ISO string of last known settings updatedAt

Exported functions:
  initSync()                              — call after login
  stopSync()                              — call on logout (final flush first)
  saveTokens(access: string, refresh: string) → void
  clearTokens()                           → void
  recordTick(domain: string, date: string) → void
  recordVisit(domain: string, date: string) → void
  recordInterval(domain, date, startedAt, endedAt) → void
  markSettingsChanged()                   → void

Buffer structure (in-memory only):
  pendingDaily: Map<"domain|date", { domain, date, timeSeconds, visitCount }>
  pendingIntervals: Array<{ domain, date, startedAt, endedAt }>
  settingsChanged: boolean

Flush logic (every config.sync.flushIntervalMs ms):
  1. Snapshot + reset pending buffers atomically (before await)
  2. POST to API_BASE + '/api/sync'
  3. Success → discard snapshot
  4. Network/5xx error → merge snapshot back into pending (no loss)
  5. 401 → attempt one token refresh → retry once → on second 401: stopSync()

Settings poll logic (every settingsPollIntervalMs ms):
  1. GET API_BASE + '/api/settings'
  2. Compare response.updatedAt with wt_settings_ts
  3. If newer → apply to chrome.storage.local using exact extension key names:
       preferences.nightMode               → "night_mode"
       preferences.viewTimeInBadge         → "view_time_in_badge"
       preferences.inactivityIntervalS     → "inactivity_interval"
       preferences.dailyNotificationEnabled → "daily_notification"
       preferences.dailyNotificationTimeMs → "daily-summary-notification-time"
       preferences.allowBlockDeferral      → "view_block_deferral"
       notificationMessage                 → "notification_message"
       blockedDomains                      → "black_list"
       timeRestrictions (map limitSeconds→time) → "restriction_list"
       timeNotifications (map thresholdSeconds→time) → "notification_list"
       blockDeferrals (map deferredUntil→Unix ms) → "view_block_deferral_time"
       pomodoro.isEnabled                  → "is-pomodoro-enabled"
       pomodoro.workSeconds                → "pomodoro-interval-work"
       pomodoro.restSeconds                → "pomodoro-interval-rest"
       pomodoro.frequency                  → "pomodoro-frequency"
       pomodoro.soundAfterWork             → "pomodoro-audio-after-work"
       pomodoro.soundAfterRest             → "pomodoro-audio-after-rest"
       pomodoro.soundAfterFinish           → "pomodoro-audio-after-finished"
  4. Update wt_settings_ts to response.updatedAt

Migration (runMigrationIfNeeded) — runs once inside initSync():
  Check wt_migrated — if true, return immediately
  Read chrome.storage.local for all 34 keys
  Build payload:
    trackedSites: tabs[].map(t => ({
      domain:       cleanDomain(t.url),  // also t.domain is available
      faviconUrl:   t.favicon,
      totalSeconds: t.summaryTime,
      totalVisits:  t.counter,
      firstSeen:    t.days[0]?.date,
      lastSeen:     t.days[t.days.length - 1]?.date
    }))
    dailyActivity: tabs[].flatMap(t => t.days.map(d => ({
      domain:      cleanDomain(t.url),
      date:        d.date,
      timeSeconds: d.summary,
      visitCount:  d.counter
    })))
    intervals: time_interval[].flatMap(e => e.intervals.flatMap(s => {
      const [start, end] = s.split('-')
      return [{ domain: e.domain, date: e.day, startedAt: start, endedAt: end ?? null }]
    }))
    settings: build from all 34 storage keys (map to API body shape)
    metadata: { reviewDate, reviewPromptAt, promoFlags: { all promo-* keys } }
  POST to API_BASE + '/api/sync/migrate'
  On success: chrome.storage.local.set({ wt_migrated: true })


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 11 — IMPLEMENTATION RULES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1.  ZERO process.env calls outside lib/config.ts. Every other file imports
    from config. No exceptions.

2.  NEVER hardcode "Tracksy" — use config.app.name. NEVER hardcode any URL,
    timeout, limit, or secret.

3.  Feature flags must gate their routes:
    ```typescript
    if (!config.features.googleAuth) {
      return NextResponse.json({ error: 'Google auth is disabled' }, { status: 403 })
    }
    ```

4.  lib/db/client.ts uses config values:
    ```typescript
    import { config } from '@/lib/config'
    const sql = postgres(config.db.url, {
      max:             config.db.poolMax,
      connect_timeout: config.db.connectTimeout,
      prepare:         false,   // required for PgBouncer compatibility
    })
    export const db = drizzle(sql, { schema })
    ```

5.  NEVER instantiate postgres() anywhere other than lib/db/client.ts.

6.  All API route bodies validated with Zod. Return 422 + issues array on
    validation failure. Never let unvalidated data reach the database.

7.  GREATEST() requires sql`` template tag in Drizzle:
    ```typescript
    sql`GREATEST(${table.column}, EXCLUDED.column_name)`
    ```

8.  formatDuration() (implement in lib/utils/time.ts):
    ```typescript
    export function formatDuration(seconds: number): string {
      if (seconds < 60)   return `${seconds}s`
      if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`
      return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`
    }
    ```

9.  All DB timestamps in UTC. Dashboard converts to user.timezone using
    Intl.DateTimeFormat in client components.

10. Heatmap data comes from hourly_activity ONLY — never raw activity_intervals.

11. SyncStatusBadge component states: "Saved ✓" (green), "Syncing…" (yellow),
    "Error" (red). After save, show: "Changes will appear in your extension
    within 60 seconds."

12. README.md must include:
    - Prerequisites: Bun 1.x, PostgreSQL 16.x
    - Full setup steps: clone → .env → db:migrate → dev
    - Every .env.example variable explained
    - How to connect the extension: set API_BASE in extension-sync-service.ts,
      add to extension build
    - VPS self-hosting notes (systemd service or pm2 process manager)
    - How to generate JWT_SECRET: openssl rand -base64 64


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 12 — COMPLETE FILE CHECKLIST
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Build ALL files. No stubs. No TODO comments. No placeholder functions.

Config & Root
  [ ] package.json
  [ ] tsconfig.json
  [ ] drizzle.config.ts
  [ ] tailwind.config.ts
  [ ] next.config.ts
  [ ] postcss.config.js
  [ ] .env.example
  [ ] README.md

Core Library
  [ ] lib/config.ts
  [ ] lib/db/schema.ts          20 tables + all relations
  [ ] lib/db/client.ts
  [ ] lib/db/migrate.ts
  [ ] lib/auth/jwt.ts
  [ ] lib/auth/middleware.ts
  [ ] lib/sync/upsert.ts
  [ ] lib/validators/index.ts
  [ ] lib/utils/domain.ts
  [ ] lib/utils/time.ts

API Routes
  [ ] app/api/auth/register/route.ts
  [ ] app/api/auth/login/route.ts
  [ ] app/api/auth/google/route.ts
  [ ] app/api/auth/refresh/route.ts
  [ ] app/api/auth/logout/route.ts
  [ ] app/api/auth/me/route.ts
  [ ] app/api/sync/route.ts
  [ ] app/api/sync/migrate/route.ts
  [ ] app/api/settings/route.ts
  [ ] app/api/settings/preferences/route.ts
  [ ] app/api/settings/blocked/route.ts
  [ ] app/api/settings/limits/route.ts
  [ ] app/api/settings/notifications/route.ts
  [ ] app/api/settings/deferrals/route.ts
  [ ] app/api/settings/pomodoro/route.ts
  [ ] app/api/stats/summary/route.ts
  [ ] app/api/stats/heatmap/route.ts
  [ ] app/api/stats/sites/route.ts
  [ ] app/api/stats/domain/[domain]/route.ts
  [ ] app/api/stats/compare/route.ts
  [ ] app/api/stats/devices/route.ts
  [ ] app/api/stats/devices/[deviceId]/route.ts
  [ ] app/api/stats/export/route.ts
  [ ] app/api/stats/data/route.ts
  [ ] app/api/categories/route.ts
  [ ] app/api/categories/[domain]/route.ts
  [ ] app/api/pomodoro/sessions/route.ts
  [ ] app/api/pomodoro/sessions/[id]/route.ts
  [ ] app/api/account/profile/route.ts
  [ ] app/api/account/password/route.ts
  [ ] app/api/account/route.ts

Dashboard Pages
  [ ] app/layout.tsx
  [ ] app/globals.css
  [ ] app/(auth)/login/page.tsx
  [ ] app/(auth)/register/page.tsx
  [ ] app/(dashboard)/layout.tsx
  [ ] app/(dashboard)/dashboard/page.tsx
  [ ] app/(dashboard)/analytics/page.tsx
  [ ] app/(dashboard)/sites/page.tsx
  [ ] app/(dashboard)/sites/[domain]/page.tsx
  [ ] app/(dashboard)/settings/layout.tsx
  [ ] app/(dashboard)/settings/preferences/page.tsx
  [ ] app/(dashboard)/settings/blocked/page.tsx
  [ ] app/(dashboard)/settings/limits/page.tsx
  [ ] app/(dashboard)/settings/notifications/page.tsx
  [ ] app/(dashboard)/settings/pomodoro/page.tsx
  [ ] app/(dashboard)/account/page.tsx

Components
  [ ] components/charts/ActivityHeatmap.tsx
  [ ] components/charts/DailyBarChart.tsx
  [ ] components/charts/TrendLineChart.tsx
  [ ] components/charts/TopSitesPie.tsx
  [ ] components/charts/ComparisonCard.tsx
  [ ] components/dashboard/StatCard.tsx
  [ ] components/dashboard/TopSitesList.tsx
  [ ] components/dashboard/TodaySummary.tsx
  [ ] components/dashboard/PomodoroWidget.tsx
  [ ] components/settings/DomainInput.tsx
  [ ] components/settings/BlockedList.tsx
  [ ] components/settings/TimeLimitRow.tsx
  [ ] components/settings/SyncStatusBadge.tsx
  [ ] components/settings/CategorySelect.tsx
  [ ] components/layout/Sidebar.tsx
  [ ] components/layout/Topbar.tsx
  [ ] components/layout/DateRangePicker.tsx
  [ ] components/ui/Button.tsx
  [ ] components/ui/Input.tsx
  [ ] components/ui/Card.tsx
  [ ] components/ui/Badge.tsx
  [ ] components/ui/Modal.tsx
  [ ] components/ui/Table.tsx
  [ ] components/ui/Toast.tsx

Extension
  [ ] extension-sync-service.ts


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SECTION 13 — BUILD ORDER & START HERE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Execute in this order:

  1. Read the Tracksy Data Audit Report in full. Every section.
     Pay special attention to:
       - Section 2.2: time_interval format "HH:MM:SS-HH:MM:SS"
       - Section 2.3: the Deffering interface (note the typo — that's the
                      real interface name in the extension codebase)
       - Section 2.4: exact pomodoro chrome key names (hyphenated)
       - Section 2.6: the promo-* and review_* metadata keys
       - Section 3.1: Tab has BOTH .url and .domain fields
       - Section 4.4: time_interval deleted daily — DB is only history source

  2. Build lib/config.ts — all other files depend on this.

  3. Build lib/db/schema.ts — verify all 20 tables and every index are present.

  4. Build lib/auth/jwt.ts and lib/auth/middleware.ts.

  5. Build lib/utils/domain.ts and lib/utils/time.ts.

  6. Build lib/sync/upsert.ts — implement all 8 sync rules from Section 7.

  7. Build lib/validators/index.ts — Zod schemas for every API body.

  8. Build all API routes: auth → sync → settings → stats → categories
                           → pomodoro → account.

  9. Build all dashboard pages and components.

  10. Build extension-sync-service.ts.

  11. Build README.md.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
CRITICAL REMINDERS — READ BEFORE WRITING CODE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  ✦  App name from config.app.name — NEVER hardcoded
  ✦  20 tables, not 14
  ✦  Zero process.env calls outside lib/config.ts
  ✦  GREATEST() with sql`` template on all time/visit upserts
  ✦  hourly_activity populated on every sync — heatmap reads from it
  ✦  Extension polls /api/settings every 60s — this is the two-way sync bridge
  ✦  Raw tokens never stored — SHA-256 hash only in DB
  ✦  cleanDomain() on every domain value before any DB write
  ✦  time_interval intervals deleted daily by extension — preserve in DB
  ✦  Promo + review metadata stored in extension_metadata.promo_flags JSON
  ✦  notification_message is a separate global key → notification_settings table
  ✦  Tab.domain already clean — but still apply cleanDomain() as safety net
  ✦  Deffering interface (typo intentional) — maps to block_deferrals table

Begin.
