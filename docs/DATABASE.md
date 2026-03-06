# Database Schema

This document describes the Tracksy Web database schema.

---

## Overview

Tracksy uses PostgreSQL with Drizzle ORM. The database stores user data, tracking activity, goals, focus blocks, and AI-related information.

---

## Entity Relationship Diagram

```
┌─────────────┐     ┌──────────────────┐
│   users     │────<│  userPreferences │
└─────────────┘     └──────────────────┘
       │
       ├────< oauth_accounts
       ├────< refresh_tokens
       │
       ├────< tracked_sites
       │     │
       │     └────< daily_activity
       │           │
       │           └────< hourly_activity
       │
       ├────< user_goals
       │     │
       │     └────< goal_progress
       │
       ├────< focus_blocks
       │
       ├────< ai_insights
       ├────< ai_suggestions
       │
       ├────< wellbeing_checkins
       │
       └────< devices
```

---

## Tables

### users

Main user table.

```sql
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  email_verified timestamp,
  password_hash text,
  full_name text,
  avatar_url text,
  timezone text DEFAULT 'UTC',
  deleted_at timestamp,
  created_at timestamp NOT NULL DEFAULT NOW(),
  updated_at timestamp NOT NULL DEFAULT NOW()
);
```

---

### oauth_accounts

OAuth provider connections.

```sql
CREATE TABLE oauth_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider text NOT NULL,
  provider_uid text NOT NULL,
  access_token text,
  refresh_token text,
  token_expires_at timestamp,
  created_at timestamp NOT NULL DEFAULT NOW(),
  updated_at timestamp NOT NULL DEFAULT NOW(),
  UNIQUE(provider, provider_uid)
);
```

---

### refresh_tokens

JWT refresh tokens for session management.

```sql
CREATE TABLE refresh_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash text NOT NULL,
  device_id text,
  expires_at timestamp NOT NULL,
  last_used timestamp,
  revoked_at timestamp,
  created_at timestamp NOT NULL DEFAULT NOW()
);
CREATE INDEX refresh_tokens_user_id_idx ON refresh_tokens(user_id);
```

---

### tracked_sites

Websites the user has visited.

```sql
CREATE TABLE tracked_sites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  domain text NOT NULL,
  favicon_url text,
  total_seconds integer NOT NULL DEFAULT 0,
  total_visits integer NOT NULL DEFAULT 0,
  first_seen timestamp NOT NULL,
  last_seen timestamp NOT NULL,
  created_at timestamp NOT NULL DEFAULT NOW(),
  updated_at timestamp NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, domain)
);
```

---

### daily_activity

Aggregated daily browsing activity per domain.

```sql
CREATE TABLE daily_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  domain text NOT NULL,
  date timestamp NOT NULL,
  time_seconds integer NOT NULL DEFAULT 0,
  visit_count integer NOT NULL DEFAULT 0,
  created_at timestamp NOT NULL DEFAULT NOW(),
  updated_at timestamp NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, domain, date)
);
```

---

### hourly_activity

Hourly breakdown of browsing activity.

```sql
CREATE TABLE hourly_activity (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  domain text NOT NULL,
  date timestamp NOT NULL,
  hour integer NOT NULL,
  time_seconds integer NOT NULL DEFAULT 0,
  session_count integer NOT NULL DEFAULT 0,
  created_at timestamp NOT NULL DEFAULT NOW(),
  updated_at timestamp NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, domain, date, hour)
);
```

---

### activity_intervals

Individual browsing sessions.

```sql
CREATE TABLE activity_intervals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  domain text NOT NULL,
  date timestamp NOT NULL,
  started_at timestamp NOT NULL,
  ended_at timestamp NOT NULL,
  created_at timestamp NOT NULL DEFAULT NOW()
);
CREATE INDEX activity_intervals_user_domain_date_idx 
  ON activity_intervals(user_id, domain, date);
```

---

### user_preferences

User settings and preferences.

```sql
CREATE TABLE user_preferences (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  night_mode boolean NOT NULL DEFAULT false,
  view_time_in_badge boolean NOT NULL DEFAULT true,
  inactivity_interval_s integer NOT NULL DEFAULT 300,
  daily_notification_enabled boolean NOT NULL DEFAULT false,
  daily_notification_time_ms integer NOT NULL DEFAULT 64800000,
  allow_block_deferral boolean NOT NULL DEFAULT true,
  show_changelog boolean NOT NULL DEFAULT true,
  install_date timestamp,
  timezone text,
  ai_suggestions_enabled boolean NOT NULL DEFAULT true,
  suggestion_aggressiveness integer NOT NULL DEFAULT 3,
  max_nudges_per_day integer NOT NULL DEFAULT 5,
  quiet_hours_start text,
  quiet_hours_end text,
  preferred_channel text NOT NULL DEFAULT 'browser',
  wellbeing_enabled boolean NOT NULL DEFAULT false,
  share_anonymised_data boolean NOT NULL DEFAULT false,
  goals_dashboard_visible boolean NOT NULL DEFAULT true,
  page_level_tracking_enabled boolean NOT NULL DEFAULT false,
  updated_at timestamp NOT NULL DEFAULT NOW()
);
```

---

### user_goals

Productivity goals.

```sql
CREATE TABLE user_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  goal_type text NOT NULL,
  scope text NOT NULL,
  domain text,
  category text,
  label text,
  target_seconds integer,
  target_days integer,
  starts_on timestamp,
  ends_on timestamp,
  enabled boolean DEFAULT true,
  created_at timestamp NOT NULL DEFAULT NOW(),
  updated_at timestamp NOT NULL DEFAULT NOW()
);
CREATE INDEX user_goals_user_id_idx ON user_goals(user_id);
```

---

### goal_progress

Goal achievement tracking.

```sql
CREATE TABLE goal_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  goal_id uuid NOT NULL REFERENCES user_goals(id) ON DELETE CASCADE,
  period_start timestamp NOT NULL,
  period_end timestamp NOT NULL,
  actual_value integer NOT NULL,
  target_value integer NOT NULL,
  is_met boolean DEFAULT false,
  created_at timestamp NOT NULL DEFAULT NOW(),
  updated_at timestamp NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, goal_id, period_start, period_end)
);
```

---

### focus_blocks

Focus session schedules.

```sql
CREATE TABLE focus_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label text,
  intent_text text,
  scheduled_start timestamp NOT NULL,
  scheduled_end timestamp NOT NULL,
  actual_start timestamp,
  actual_end timestamp,
  recurrence text,
  recurrence_day_of_week integer,
  blocked_categories jsonb,
  blocked_domains jsonb,
  adherence_score integer,
  distraction_seconds integer,
  enabled boolean DEFAULT true,
  created_at timestamp NOT NULL DEFAULT NOW(),
  updated_at timestamp NOT NULL DEFAULT NOW()
);
CREATE INDEX focus_blocks_user_id_idx ON focus_blocks(user_id);
CREATE INDEX focus_blocks_scheduled_start_idx ON focus_blocks(scheduled_start);
```

---

### ai_insights

AI-generated behavior insights.

```sql
CREATE TABLE ai_insights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  insight_type text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  generated_at timestamp NOT NULL,
  bookmarked boolean DEFAULT false,
  dismissed boolean DEFAULT false,
  created_at timestamp NOT NULL DEFAULT NOW()
);
CREATE INDEX ai_insights_user_id_idx ON ai_insights(user_id);
CREATE INDEX ai_insights_generated_at_idx ON ai_insights(generated_at);
```

---

### ai_suggestions

AI-powered suggestions.

```sql
CREATE TABLE ai_suggestions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  description text,
  status text DEFAULT 'pending',
  created_at timestamp NOT NULL DEFAULT NOW(),
  updated_at timestamp NOT NULL DEFAULT NOW()
);
CREATE INDEX ai_suggestions_user_id_idx ON ai_suggestions(user_id);
CREATE INDEX ai_suggestions_status_idx ON ai_suggestions(status);
```

---

### wellbeing_checkins

User mood and energy tracking.

```sql
CREATE TABLE wellbeing_checkins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mood integer NOT NULL,
  energy integer NOT NULL,
  notes text,
  created_at timestamp NOT NULL DEFAULT NOW()
);
CREATE INDEX wellbeing_checkins_user_id_idx ON wellbeing_checkins(user_id);
CREATE INDEX wellbeing_checkins_created_at_idx ON wellbeing_checkins(created_at);
```

---

### devices

Connected browser extensions.

```sql
CREATE TABLE devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_id text NOT NULL,
  device_name text,
  user_agent text,
  last_seen timestamp,
  created_at timestamp NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX devices_user_device_idx ON devices(user_id, device_id);
```

---

## Migrations

Manage schema changes with Drizzle:

```bash
# Generate migration from schema changes
pnpm db:generate

# Push schema to database
pnpm db:push

# Open Drizzle Studio
pnpm db:studio
```

---

## Indexes Summary

| Table | Index | Purpose |
|-------|-------|---------|
| refresh_tokens | user_id | Token lookups |
| tracked_sites | user_id, domain | Site lookups |
| daily_activity | user_id, domain, date | Activity queries |
| user_goals | user_id | Goal retrieval |
| focus_blocks | user_id, scheduled_start | Block queries |
| ai_insights | user_id, generated_at | Insight queries |
| wellbeing_checkins | user_id, created_at | Check-in queries |

---

## Soft Deletes

The `users` table uses a soft delete pattern:
- `deleted_at` set instead of row deletion
- Queries should filter: `WHERE deleted_at IS NULL`
