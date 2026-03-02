# Tracksy

A full-stack web application for tracking browsing activity from the Tracksy Chrome extension. Provides analytics dashboard, settings management, and two-way sync with the extension.

## Features

- **Real-time Sync**: Automatic data synchronization from Chrome extension every 8 seconds
- **Analytics Dashboard**: Daily/weekly/monthly stats, heatmaps, top sites, trends
- **Settings Management**: Blocked sites, time limits, notifications, Pomodoro timer
- **Two-way Sync**: Settings changes in dashboard propagate to extension
- **Data Export**: Export tracking data as CSV or JSON
- **Goals**: Set daily/weekly limits, minimums, or streaks with progress tracking
- **Focus Blocks**: Schedule focused work sessions with domain blocking
- **AI Suggestions**: Smart nudges based on activity patterns (9 rules)
- **AI Insights**: Weekly behavioral analysis and recommendations
- **Calendar Integration** (Phase 2): Meeting-aware focus suggestions
- **Wellbeing Tracking** (Phase 3): Mood, energy, and stress check-ins

## Prerequisites

- **Runtime**: Bun 1.x
- **Database**: PostgreSQL 16.x (self-hosted)
- **Node.js**: 18.x+ (for development)

## Quick Start

```bash
# 1. Clone and install dependencies
bun install

# 2. Copy environment file
cp .env.example .env

# 3. Configure environment variables (see below)
nano .env

# 4. Generate database migrations
bun run db:generate

# 5. Run migrations
bun run db:migrate

# 6. Start development server
bun run dev
```

Visit `http://localhost:3000` to access the dashboard.

## Environment Variables

### Application

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_NAME` | Application name | `Tracksy` |
| `APP_URL` | Public URL | `http://localhost:3000` |
| `NODE_ENV` | Environment | `development` |

### Database

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | Required |
| `DATABASE_POOL_MAX` | Max connections | `20` |
| `DATABASE_CONNECT_TIMEOUT` | Timeout (seconds) | `10` |

### Authentication

| Variable | Description | Default |
|----------|-------------|---------|
| `JWT_SECRET` | Secret key for JWT signing | Required |
| `JWT_ACCESS_EXPIRES` | Access token expiry | `15m` |
| `JWT_REFRESH_EXPIRES` | Refresh token expiry | `90d` |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID | - |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret | - |

Generate a secure JWT secret:
```bash
openssl rand -base64 64
```

### Sync Settings

| Variable | Description | Default |
|----------|-------------|---------|
| `SYNC_FLUSH_INTERVAL_MS` | Extension sync interval | `8000` |
| `SYNC_MAX_DAILY_ROWS` | Max daily rows per sync | `500` |
| `SYNC_MAX_INTERVAL_ROWS` | Max interval rows per sync | `2000` |
| `SETTINGS_POLL_INTERVAL_MS` | Settings poll interval | `60000` |

### Feature Flags

| Variable | Description | Default |
|----------|-------------|---------|
| `FEATURE_REGISTRATION` | Allow new user registration | `true` |
| `FEATURE_GOOGLE_AUTH` | Enable Google OAuth | `true` |
| `FEATURE_EMAIL_VERIFICATION` | Require email verification | `false` |
| `FEATURE_SITE_CATEGORIES` | Enable site categories | `true` |
| `FEATURE_POMODORO_SESSIONS` | Enable Pomodoro tracking | `true` |
| `FEATURE_DATA_EXPORT` | Enable data export | `true` |
| `FEATURE_GOALS` | Enable Goals dashboard | `true` |
| `FEATURE_AI_SUGGESTIONS` | Enable AI suggestions | `true` |
| `FEATURE_FOCUS_BLOCKS` | Enable Focus Blocks | `true` |
| `FEATURE_CALENDAR_SYNC` | Enable Calendar integration (Phase 2) | `false` |
| `FEATURE_WELLBEING` | Enable Wellbeing check-ins (Phase 3) | `false` |
| `FEATURE_PAGE_LEVEL_TRACKING` | Enable page-level tracking (Phase 3) | `false` |
| `FEATURE_SESSION_INTENTS` | Enable session intents (Phase 2) | `false` |

### AI Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `AI_SUGGESTION_COOLDOWN_HOURS` | Hours before same rule can trigger again | `24` |
| `AI_MAX_WEEKLY_INSIGHTS` | Max weekly insights per user | `5` |
| `AI_DISTRACTION_THRESHOLD_MINUTES` | Minutes on distracting domain before nudge | `30` |
| `AI_FOCUS_THRESHOLD_MINUTES` | Minutes of focused work before break nudge | `90` |
| `AI_MAX_SUGGESTIONS_PER_DAY` | Max suggestions shown per day | `5` |
| `AI_SUGGESTION_RETENTION_DAYS` | Days to retain non-accepted suggestions | `180` |
| `FOCUS_BLOCK_REMINDER_MINUTES` | Minutes before focus block to send reminder | `10` |
| `RETENTION_NOTIFICATION_DELIVERY_DAYS` | Days to retain notification delivery records | `90` |
| `RETENTION_PAGE_VISITS_DAYS` | Days to retain page visit records | `30` |
| `CALENDAR_ENCRYPTION_KEY` | 32-byte hex key for calendar token encryption | - |

Generate a calendar encryption key:
```bash
openssl rand -hex 32
```

## AI Layer Setup

Tracksy includes an AI layer that provides smart suggestions, insights, and focus block management. The AI system is designed with privacy-first principles and feature flags for phased rollout.

### Phase 1 (Enabled by Default)
- **Goals**: Set daily/weekly limits or minimums, track streaks
- **Focus Blocks**: Schedule focused work sessions with domain blocking
- **AI Suggestions**: Real-time nudges based on activity patterns
- **AI Insights**: Weekly behavioral insights

### Phase 2 (Disabled by Default)
- **Calendar Sync**: Connect Google Calendar for meeting-aware suggestions
- **Session Intents**: Tag Pomodoro sessions with goals

### Phase 3 (Disabled by Default)
- **Wellbeing Check-ins**: Mood/energy/stress tracking
- **Page-Level Tracking**: On-device URL classification (raw URLs never synced)

### Feature Flag Configuration

For production deployments, adjust feature flags in your environment:

```bash
# Phase 1 (defaults to true - enabled)
FEATURE_GOALS=true
FEATURE_AI_SUGGESTIONS=true
FEATURE_FOCUS_BLOCKS=true

# Phase 2 (defaults to false - disabled)
FEATURE_CALENDAR_SYNC=true
FEATURE_SESSION_INTENTS=true

# Phase 3 (defaults to false - disabled)
FEATURE_WELLBEING=true
FEATURE_PAGE_LEVEL_TRACKING=true
```

### Background Jobs

The AI system uses background jobs for:
- Nightly goal evaluation (00:05 UTC)
- Weekly insight generation (Monday 01:00 UTC)
- Focus block adherence scoring (every 5 minutes)
- Calendar sync (every 30 minutes when enabled)
- Data pruning (daily 02:00-02:30 UTC)

Jobs are registered in `instrumentation.ts` and run in the Node.js runtime only.

## Connecting the Chrome Extension

1. **Build the extension**:
   ```bash
   # In your extension's src/ directory
   cp /path/to/tracksy-api/extension-sync-service.ts ./
   ```

2. **Configure API base**:
   Open `extension-sync-service.ts` and set `API_BASE`:
   ```typescript
   const API_BASE = 'https://your-production-url.com'
   ```

3. **Add to extension build**:
   Import and initialize in your extension's background script:
   ```typescript
   import { initSync, stopSync, saveTokens, recordTick, recordVisit, recordInterval } from './extension-sync-service'
   
   // After login
   await saveTokens(accessToken, refreshToken)
   await initSync()
   
   // Track time
   recordTick(domain, date)
   recordVisit(domain, date)
   recordInterval(domain, date, startTime, endTime)
   ```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login with email/password
- `POST /api/auth/google` - Login with Google
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - Logout (revoke refresh token)
- `GET /api/auth/me` - Get current user

### Sync
- `POST /api/sync` - Real-time data sync
- `POST /api/sync/migrate` - Initial data migration

### Settings
- `GET /api/settings` - Get all settings (extension polls this)
- `PUT /api/settings/preferences` - Update preferences
- `PUT /api/settings/blocked` - Update blocked domains
- `PUT /api/settings/limits` - Update time limits
- `PUT /api/settings/notifications` - Update notifications
- `PUT /api/settings/pomodoro` - Update Pomodoro settings

### Stats
- `GET /api/stats/summary` - Get summary stats
- `GET /api/stats/heatmap` - Get heatmap data
- `GET /api/stats/sites` - Get all tracked sites
- `GET /api/stats/domain/:domain` - Get domain details
- `GET /api/stats/compare` - Compare periods
- `GET /api/stats/export` - Export data

### Goals
- `GET /api/goals` - Get all goals
- `POST /api/goals` - Create a new goal
- `GET /api/goals/:id` - Get goal by ID
- `PUT /api/goals/:id` - Update a goal
- `DELETE /api/goals/:id` - Delete a goal
- `GET /api/goals/progress` - Get goal progress

### Focus Blocks
- `GET /api/focus/blocks` - Get all focus blocks
- `POST /api/focus/blocks` - Create a new focus block
- `GET /api/focus/blocks/next` - Get next upcoming focus block
- `PATCH /api/focus/blocks/:id` - Update a focus block
- `DELETE /api/focus/blocks/:id` - Delete a focus block

### AI Suggestions
- `GET /api/ai/suggestions` - Get AI suggestions
- `POST /api/ai/suggestions/evaluate` - Trigger rule engine evaluation
- `PATCH /api/ai/suggestions/:id` - Update suggestion outcome (accept/dismiss/snooze)

### AI Insights
- `GET /api/ai/insights` - Get weekly AI insights
- `PATCH /api/ai/insights/:id` - Save or dismiss an insight

### AI Settings
- `GET /api/ai/settings` - Get AI preferences

### Wellbeing (Phase 3)
- `GET /api/wellbeing/checkins` - Get wellbeing check-ins
- `POST /api/wellbeing/checkins` - Submit a wellbeing check-in

### Calendar (Phase 2)
- `POST /api/calendar/connect` - Connect calendar integration
- `DELETE /api/calendar/connect/:id` - Disconnect calendar integration
- `POST /api/calendar/sync` - Trigger calendar sync

### Session Intents (Phase 2)
- `GET /api/ai/intents` - Get session intents
- `POST /api/ai/intents` - Create a session intent

## Development Commands

```bash
bun run dev          # Start development server
bun run build       # Build for production
bun run start        # Start production server
bun run typecheck   # TypeScript check
bun run db:generate # Generate migrations
bun run db:migrate  # Run migrations
bun run db:studio   # Open Drizzle Studio
bun run db:seed     # Seed sample users with data
```

## Sample Data

To test the application, you can seed the database with sample users:

```bash
bun run db:seed
```

This creates 2 users with 14 days of browsing history:

| Email | Password |
|-------|----------|
| demo@tracksy.app | demo123 |
| john@example.com | john123 |

**Note:** To re-seed, first delete existing users:
```sql
DELETE FROM users;
```

## Self-Hosting

### Production Setup

1. **Build the application**:
   ```bash
   bun run build
   ```

2. **Set environment**:
   Set `NODE_ENV=production` in your `.env` file.

3. **Run with PM2**:
   ```bash
   pm2 start "bun run start" --name tracksy
   ```

4. **Or run with systemd**:
   
   Create `/etc/systemd/system/tracksy.service`:
   ```ini
   [Unit]
   Description=Tracksy
   After=network.target postgresql.service
   
   [Service]
   Type=simple
   User=www-data
   WorkingDirectory=/var/www/tracksy
   ExecStart=/usr/bin/bun run start
   Restart=always
   
   [Install]
   WantedBy=multi-user.target
   ```

5. **Set up reverse proxy** (nginx):
   ```nginx
   server {
       server_name tracksy.example.com;
       
       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

## Project Structure

```
tracksy/
├── app/                    # Next.js app router pages
│   ├── api/               # API routes
│   │   ├── goals/        # Goals API
│   │   ├── focus/        # Focus blocks API
│   │   ├── ai/           # AI suggestions, insights, settings
│   │   ├── wellbeing/    # Wellbeing check-ins (Phase 3)
│   │   └── calendar/     # Calendar sync (Phase 2)
│   ├── (auth)/           # Auth pages (login, register)
│   └── (dashboard)/      # Dashboard pages
│       ├── goals/        # Goals dashboard
│       ├── focus/        # Focus blocks dashboard
│       ├── ai/           # AI insights page
│       └── settings/ai/  # AI settings page
├── components/            # React components
│   ├── ui/               # Base UI components
│   ├── layout/           # Layout components
│   ├── dashboard/        # Dashboard components
│   ├── settings/         # Settings components
│   ├── charts/           # Chart components
│   ├── goals/            # Goals components
│   ├── focus/            # Focus blocks components
│   ├── ai/               # AI components
│   └── wellbeing/         # Wellbeing components (Phase 3)
├── lib/                   # Core library
│   ├── config.ts         # Environment config
│   ├── db/               # Database (Drizzle)
│   ├── auth/             # Authentication
│   ├── sync/             # Sync logic
│   ├── ai/               # AI rules engine and evaluator
│   │   ├── rules.ts      # Rule engine (9 rules)
│   │   ├── evaluator.ts  # Batch evaluator & insight generator
│   │   └── page-classifier.ts  # On-device URL classifier
│   ├── jobs/             # Background job scheduler
│   ├── crypto.ts         # AES-256-GCM encryption
│   ├── validators/       # Zod schemas
│   └── utils/            # Utilities
├── instrumentation.ts     # Next.js instrumentation (job bootstrap)
└── extension-sync-service.ts  # Chrome extension sync
```

## License

MIT
