**TRACKSY**

**AI INTELLIGENCE LAYER**

MASTER BUILD PROMPT — PHASE EXTENSION

*Full-Stack AI Enhancement: Goals · Suggestions · Focus Blocks · Wellbeing*

|                           |                                                                       |
|---------------------------|-----------------------------------------------------------------------|
| **Companion To**          | Tracksy Master Build Prompt (Final)                                   |
| **Existing Tables**       | 20 (Auth + Tracking + Settings + Analytics + Sync)                    |
| **New Tables (This Doc)** | 12 (Goals + AI Engine + Focus + Wellbeing + Notifications + Calendar) |
| **Grand Total Tables**    | **32**                                                                |
| **Stack**                 | Next.js 15 · Drizzle ORM · PostgreSQL 16 · Bun 1.x                    |

**IMPORTANT — READ BEFORE WRITING ANY CODE**

*This document extends, never replaces, the original Tracksy Master Build Prompt.*

*Both documents must be read in full before writing a single line of code.*

**HOW TO USE THIS DOCUMENT**

This is the AI Intelligence Layer extension to the Tracksy Master Build Prompt. It defines every additional database table, API route, UI page, configuration variable, and implementation rule needed to add goal tracking, a rule-based AI suggestion engine, focus blocks, smart notification delivery, wellbeing check-ins, and calendar integration to the existing Tracksy application.

**Prerequisites before reading this document:**

- Read the Tracksy Data Audit Report in full (both sections).

- Read the Tracksy Master Build Prompt (Final) in full (all 13 sections).

- Build and verify the original 20-table schema before adding anything from this document.

- Ensure all original API routes pass basic smoke tests before extending them.

**Build sequence for this document:**

1.  Add all new environment variables to .env.example and lib/config.ts.

2.  Add the 12 new tables to lib/db/schema.ts (Phase 1 tables first).

3.  Run drizzle-kit generate and bun lib/db/migrate.ts.

4.  Build lib/ai/rules.ts — the rule-based suggestion engine.

5.  Build lib/ai/evaluator.ts — the goal progress evaluator.

6.  Build all new API routes in the order listed in Section 6.

7.  Extend the existing dashboard pages with new UI components.

8.  Build the new /ai and /goals dashboard pages.

9.  Add the AI Settings page to /account.

10. Verify all feature flags gate their routes correctly.

|                                                                                                                                                                                                              |
|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| **⚠ CRITICAL** Never call process.env directly. All new environment variables must be added to lib/config.ts and accessed via the config object. This is non-negotiable per the original build prompt rules. |

|                                                                                                                                                                                                                            |
|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| **⚠ CRITICAL** All new tables must use UUID PKs via defaultRandom(), all timestamps must use withTimezone: true, and every user_id FK must include ON DELETE CASCADE. Do not deviate from the existing schema conventions. |

**SECTION 1 — PROJECT OVERVIEW & PHILOSOPHY**

**1A. What This Document Adds**

The original Tracksy application is a passive recorder. It captures what you do and shows it back to you. This extension makes it an active companion: it knows what you are trying to achieve, watches whether you are on track, and speaks up at the right moment with the right suggestion.

The AI layer is deliberately rule-based in its first implementation. There is no machine learning model, no external AI API call, and no training pipeline. The intelligence comes from well-designed rules applied to the rich behavioural data the original application already collects. This approach means:

- Zero additional infrastructure (no GPU, no vector database, no model hosting).

- Deterministic, auditable behaviour — you can read exactly why a suggestion was made.

- A clean data foundation that a real ML model can be trained on later, once sufficient labelled signal (accepted/dismissed suggestions, goal outcomes) has accumulated.

**1B. Design Principles**

| **Principle**                       | **What It Means In Practice**                                                                                                                                              |
|-------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Earn trust before asking for data   | Goals and focus blocks provide immediate value with zero personal data beyond what the app already has. Mood check-ins and calendar sync are gated behind explicit opt-in. |
| Passive over active data collection | Infer what you can from existing browsing data before asking the user to input anything. Ask only when the gap between observed and needed data is significant.            |
| Every suggestion is accountable     | Every suggestion row records its trigger context, what rule fired, and the user's reaction. Nothing is sent and forgotten.                                                 |
| User controls the AI's knowledge    | A dedicated AI Settings page lets users toggle every data category, read what the AI knows, and delete their AI history with one click.                                    |
| Phased rollout, not big bang        | Phase 1 ships with goals + suggestions + focus blocks. Phases 2 and 3 unlock only when Phase 1 data validates the approach.                                                |
| No process.env outside config.ts    | Identical to the original build prompt. All new flags follow the same pattern.                                                                                             |

**SECTION 2 — PHASED ROLLOUT PLAN**

The 12 new tables are divided into three phases. Phase 1 ships with the application. Phases 2 and 3 are database-ready from day one (migrations run, tables exist) but are gated behind feature flags that default to false. This means the schema is always in its final state, but features unlock progressively.

**Phase 1 — Immediate Value (Ship With Application)**

|                                                                                                                                             |
|---------------------------------------------------------------------------------------------------------------------------------------------|
| **▶ PHASE 1** These features deliver measurable productivity gains with no additional data collection beyond what the app already captures. |

| **Table**               | **Purpose**                                  | **User Input Required**       |
|-------------------------|----------------------------------------------|-------------------------------|
| user_goals              | What the user is trying to achieve           | Minimal — one-time setup      |
| goal_progress           | Daily snapshot of goal adherence             | None — computed automatically |
| focus_blocks            | Scheduled deep-work windows                  | Minimal — schedule entry      |
| ai_suggestions          | Log of every suggestion shown and acted upon | None — system-generated       |
| notification_deliveries | Delivery and engagement tracking for nudges  | None — system-generated       |

**Phase 2 — Enhanced Personalisation (Unlock After 90 Days)**

|                                                                                                                                                                                                    |
|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| **▶ PHASE 2** Unlock only when \>40% of users have at least one Pomodoro session and goal progress data exists for 30+ days. Requires FEATURE_SESSION_INTENTS=true and FEATURE_CALENDAR_SYNC=true. |

| **Table**             | **Purpose**                                        | **Unlock Condition**         |
|-----------------------|----------------------------------------------------|------------------------------|
| session_intents       | Optional one-field intent tag on Pomodoro sessions | FEATURE_SESSION_INTENTS=true |
| calendar_integrations | OAuth token storage for Google/Outlook             | FEATURE_CALENDAR_SYNC=true   |
| calendar_events       | Busy/free time cache from calendar APIs            | FEATURE_CALENDAR_SYNC=true   |

**Phase 3 — Advanced Signals (Unlock When Phase 2 Validates Model)**

|                                                                                                                                                                                                         |
|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| **▶ PHASE 3** Unlock only when suggestion acceptance rates are measurable and specific query patterns in production are demonstrably slow. Requires explicit user opt-in for every table in this phase. |

| **Table**                  | **Purpose**                                                 | **Unlock Condition**                                    |
|----------------------------|-------------------------------------------------------------|---------------------------------------------------------|
| wellbeing_checkins         | Daily mood/energy self-report (3-state, once daily)         | FEATURE_WELLBEING=true + user opt-in                    |
| page_visits                | On-device-classified category-only page visits (no raw URL) | FEATURE_PAGE_LEVEL_TRACKING=true + user opt-in          |
| user_behaviour_profile     | Pre-aggregated feature store for AI inference speed         | Only when specific production queries are provably slow |
| weekly_behaviour_snapshots | Historical record of behaviour_profile for trend detection  | Alongside user_behaviour_profile                        |

**SECTION 3 — ENVIRONMENT VARIABLES & CONFIGURATION**

Add ALL of the following to .env.example and to lib/config.ts. No other file may call process.env. This section lists only the additions — the original 34 environment variables remain unchanged.

**3A. New .env.example Additions**

|                                                                           |
|---------------------------------------------------------------------------|
| \# ── AI Suggestion Engine ────────────────────────────────────────────── |
| \# Master switch — enables all AI suggestion routes and UI                |
| FEATURE_AI_SUGGESTIONS=true                                               |
|                                                                           |
| \# Rule engine: minimum minutes on a distracting domain before nudging    |
| AI_DISTRACTION_THRESHOLD_MINUTES=30                                       |
|                                                                           |
| \# Minimum minutes of continuous focused work before suggesting a break   |
| AI_FOCUS_THRESHOLD_MINUTES=90                                             |
|                                                                           |
| \# How many hours of quiet after a dismissed suggestion before re-showing |
| AI_SUGGESTION_COOLDOWN_HOURS=2                                            |
|                                                                           |
| \# Maximum suggestions shown per day per user                             |
| AI_MAX_SUGGESTIONS_PER_DAY=5                                              |
|                                                                           |
| \# ── Goals ───────────────────────────────────────────────────────────── |
| FEATURE_GOALS=true                                                        |
|                                                                           |
| \# ── Focus Blocks ─────────────────────────────────────────────────────  |
| FEATURE_FOCUS_BLOCKS=true                                                 |
|                                                                           |
| \# Minutes before a focus block starts to send a reminder nudge           |
| FOCUS_BLOCK_REMINDER_MINUTES=10                                           |
|                                                                           |
| \# ── Session Intents (Phase 2) ───────────────────────────────────────── |
| FEATURE_SESSION_INTENTS=false                                             |
|                                                                           |
| \# ── Calendar Sync (Phase 2) ──────────────────────────────────────────  |
| FEATURE_CALENDAR_SYNC=false                                               |
| GOOGLE_CALENDAR_CLIENT_ID=your-calendar-client-id                         |
| GOOGLE_CALENDAR_CLIENT_SECRET=your-calendar-client-secret                 |
|                                                                           |
| \# ── Wellbeing (Phase 3) ──────────────────────────────────────────────  |
| FEATURE_WELLBEING=false                                                   |
|                                                                           |
| \# ── Page-Level Tracking (Phase 3, on-device classification only) ─────  |
| FEATURE_PAGE_LEVEL_TRACKING=false                                         |
|                                                                           |
| \# ── Notification Delivery Tracking ──────────────────────────────────   |
| \# Days to retain raw notification_deliveries rows before pruning         |
| NOTIFICATION_DELIVERY_RETENTION_DAYS=90                                   |
|                                                                           |
| \# ── AI Insights ──────────────────────────────────────────────────────  |
| \# Maximum weekly AI insight messages to generate and store per user      |
| AI_MAX_WEEKLY_INSIGHTS=5                                                  |
|                                                                           |
| \# ── Data Retention Policies ──────────────────────────────────────────  |
| \# Days to retain raw page_visits rows before aggregating and deleting    |
| PAGE_VISITS_RETENTION_DAYS=30                                             |
|                                                                           |
| \# Days to retain suggestion rows (accepted ones kept indefinitely)       |
| AI_SUGGESTION_RETENTION_DAYS=180                                          |

**3B. lib/config.ts Additions**

Add the following keys to the existing config object in lib/config.ts. Insert after the existing features block.

|                                                                            |
|----------------------------------------------------------------------------|
| // Add inside the existing \`features\` block:                             |
| features: {                                                                |
| // ... existing feature flags ...                                          |
| aiSuggestions: flag('FEATURE_AI_SUGGESTIONS', true),                       |
| goals: flag('FEATURE_GOALS', true),                                        |
| focusBlocks: flag('FEATURE_FOCUS_BLOCKS', true),                           |
| sessionIntents: flag('FEATURE_SESSION_INTENTS', false),                    |
| calendarSync: flag('FEATURE_CALENDAR_SYNC', false),                        |
| wellbeing: flag('FEATURE_WELLBEING', false),                               |
| pageLevelTracking: flag('FEATURE_PAGE_LEVEL_TRACKING', false),             |
| },                                                                         |
|                                                                            |
| // Add as a new top-level key:                                             |
| ai: {                                                                      |
| distractionThresholdMinutes: num('AI_DISTRACTION_THRESHOLD_MINUTES', 30),  |
| focusThresholdMinutes: num('AI_FOCUS_THRESHOLD_MINUTES', 90),              |
| suggestionCooldownHours: num('AI_SUGGESTION_COOLDOWN_HOURS', 2),           |
| maxSuggestionsPerDay: num('AI_MAX_SUGGESTIONS_PER_DAY', 5),                |
| maxWeeklyInsights: num('AI_MAX_WEEKLY_INSIGHTS', 5),                       |
| suggestionRetentionDays: num('AI_SUGGESTION_RETENTION_DAYS', 180),         |
| },                                                                         |
|                                                                            |
| focusBlocks: {                                                             |
| reminderMinutes: num('FOCUS_BLOCK_REMINDER_MINUTES', 10),                  |
| },                                                                         |
|                                                                            |
| calendar: {                                                                |
| googleClientId: optional('GOOGLE_CALENDAR_CLIENT_ID', ''),                 |
| googleClientSecret: optional('GOOGLE_CALENDAR_CLIENT_SECRET', ''),         |
| },                                                                         |
|                                                                            |
| retention: {                                                               |
| notificationDeliveryDays: num('NOTIFICATION_DELIVERY_RETENTION_DAYS', 90), |
| pageVisitsDays: num('PAGE_VISITS_RETENTION_DAYS', 30),                     |
| },                                                                         |

**SECTION 4 — DATABASE SCHEMA (12 NEW TABLES)**

Add all tables below to lib/db/schema.ts alongside the existing 20 tables. All conventions from the original schema apply: UUID PKs via defaultRandom(), all timestamps withTimezone: true, ON DELETE CASCADE on every user_id FK.

|                                                                                                                                                                                        |
|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| **NOTE** Tables are presented in build order. Build Phase 1 tables first, run migrations, verify, then proceed to Phase 2 and 3 tables. Each table's phase is indicated in its header. |

**GROUP 6 — GOALS (2 Tables) · Phase 1**

**TABLE: user_goals**

Purpose: Stores the user's explicit productivity targets. A goal has a type (limit or minimum), a scope (domain, category, or total), and a target value. Goals drive the AI suggestion engine's primary decision loop.

| **Column**     | **Type**             | **Notes / Constraints**                                                               |
|----------------|----------------------|---------------------------------------------------------------------------------------|
| id             | uuid PK              | defaultRandom()                                                                       |
| user_id        | uuid FK → users      | ON DELETE CASCADE · INDEX                                                             |
| goal_type      | text NOT NULL        | CHECK IN ('daily_limit', 'weekly_limit', 'daily_minimum', 'weekly_minimum', 'streak') |
| scope          | text NOT NULL        | CHECK IN ('domain', 'category', 'total')                                              |
| domain         | text NULLABLE        | null when scope != 'domain' · cleanDomain() applied on write                          |
| category       | text NULLABLE        | null when scope != 'category' · must match site_categories.category values            |
| target_seconds | integer NULLABLE     | null for streak goals · must be positive                                              |
| target_days    | integer NULLABLE     | for streak goals only · CHECK \> 0                                                    |
| label          | text NULLABLE        | user-defined name, e.g. 'No more than 1h social media'                                |
| active         | boolean NOT NULL     | default true · inactive goals still appear in history                                 |
| starts_on      | date NULLABLE        | null = effective immediately                                                          |
| ends_on        | date NULLABLE        | null = indefinite                                                                     |
| created_at     | timestamptz NOT NULL | defaultNow()                                                                          |
| updated_at     | timestamptz NOT NULL | defaultNow()                                                                          |

Indexes: INDEX(user_id) · INDEX(user_id, active) · INDEX(user_id, scope, domain)

**TABLE: goal_progress**

Purpose: Daily snapshot of actual vs target for every active goal. Written by a nightly background job (or on-demand when the stats for a date are finalised). Never modified once written — append-only. The AI reads this table to compute goal adherence rates and identify at-risk days.

| **Column**     | **Type**             | **Notes / Constraints**                            |
|----------------|----------------------|----------------------------------------------------|
| goal_id        | uuid FK → user_goals | ON DELETE CASCADE · part of composite PK           |
| date           | date NOT NULL        | part of composite PK                               |
| actual_seconds | integer NOT NULL     | denormalised from daily_activity for speed         |
| target_seconds | integer NULLABLE     | snapshot of goal.target_seconds at time of writing |
| met            | boolean NOT NULL     | true if goal was satisfied for this date           |
| created_at     | timestamptz NOT NULL | defaultNow()                                       |

Primary Key: (goal_id, date) · INDEX(goal_id, date DESC)

Note: This table is append-only. Do not UPDATE existing rows. If recalculation is needed, DELETE and re-INSERT.

**GROUP 7 — AI ENGINE (2 Tables) · Phase 1**

**TABLE: ai_suggestions**

Purpose: The central audit log for every suggestion the AI engine produces. Records what was shown, the rule that triggered it, the context at the time, and every user interaction. This is the most important table for training a future ML model — every row is a labelled example.

| **Column**           | **Type**             | **Notes / Constraints**                                                                                                                               |
|----------------------|----------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------|
| id                   | uuid PK              | defaultRandom()                                                                                                                                       |
| user_id              | uuid FK → users      | ON DELETE CASCADE · INDEX                                                                                                                             |
| rule_id              | text NOT NULL        | Identifier of the rule that fired, e.g. 'DAILY_LIMIT_AT_RISK' · see Section 5 for full rule list                                                      |
| suggestion_type      | text NOT NULL        | CHECK IN ('reduce_domain', 'take_break', 'start_focus_block', 'goal_at_risk', 'goal_met', 'streak_at_risk', 'weekly_insight', 'focus_block_reminder') |
| title                | text NOT NULL        | Short display title shown to user, max 80 chars                                                                                                       |
| body                 | text NOT NULL        | Full suggestion text, max 400 chars                                                                                                                   |
| cta_label            | text NULLABLE        | Call-to-action button label, e.g. 'Block it now'                                                                                                      |
| cta_action           | text NULLABLE        | CHECK IN ('block_domain', 'start_pomodoro', 'view_goal', 'dismiss', null)                                                                             |
| trigger_domain       | text NULLABLE        | Domain that triggered suggestion, if applicable                                                                                                       |
| trigger_category     | text NULLABLE        | Category that triggered suggestion, if applicable                                                                                                     |
| trigger_context      | jsonb NOT NULL       | Snapshot of key metrics at trigger time: { currentSeconds, targetSeconds, percentUsed, dayOfWeek, hourOfDay, activeFocusBlock }                       |
| shown_at             | timestamptz NOT NULL | defaultNow()                                                                                                                                          |
| dismissed_at         | timestamptz NULLABLE | null until user dismisses                                                                                                                             |
| accepted_at          | timestamptz NULLABLE | null until user accepts the CTA                                                                                                                       |
| snoozed_until        | timestamptz NULLABLE | set when user chooses 'Remind me later'                                                                                                               |
| snooze_hours         | smallint NULLABLE    | how long the snooze was for — training signal                                                                                                         |
| outcome              | text NULLABLE        | CHECK IN ('accepted', 'dismissed', 'snoozed', 'ignored', 'expired')                                                                                   |
| post_outcome_seconds | integer NULLABLE     | Seconds spent on trigger_domain in the 30 min after outcome — measures real-world effectiveness                                                       |
| feedback_score       | smallint NULLABLE    | CHECK 1–5 · optional thumbs rating shown after outcome                                                                                                |
| feedback_text        | text NULLABLE        | Optional free-text feedback · max 500 chars                                                                                                           |

Indexes: INDEX(user_id, shown_at DESC) · INDEX(user_id, outcome) · INDEX(user_id, rule_id) · INDEX(user_id, shown_at DESC) — prune rows older than config.ai.suggestionRetentionDays where outcome != 'accepted'

**TABLE: ai_insights**

Purpose: Stores the AI's weekly synthesised observations shown to the user on their dashboard. These are human-readable, positive-framing summaries like 'Your focus time increased 22% this week' or 'You consistently drift to news sites between 2–3 PM.' Unlike suggestions (which are real-time nudges), insights are generated in a weekly batch job and persisted so the user can review past weeks.

| **Column**      | **Type**               | **Notes / Constraints**                                                                                                                           |
|-----------------|------------------------|---------------------------------------------------------------------------------------------------------------------------------------------------|
| id              | uuid PK                | defaultRandom()                                                                                                                                   |
| user_id         | uuid FK → users        | ON DELETE CASCADE · INDEX                                                                                                                         |
| week_start      | date NOT NULL          | ISO week start (Monday) · UNIQUE(user_id, week_start, insight_type)                                                                               |
| insight_type    | text NOT NULL          | CHECK IN ('focus_improvement', 'distraction_pattern', 'goal_summary', 'streak_milestone', 'best_hour', 'worst_hour', 'category_shift', 'general') |
| title           | text NOT NULL          | One-line headline, max 100 chars                                                                                                                  |
| body            | text NOT NULL          | 2–3 sentence explanation, max 600 chars                                                                                                           |
| metric_value    | numeric(10,2) NULLABLE | Key metric that anchors the insight, e.g. 22.4 for '22% improvement'                                                                              |
| metric_unit     | text NULLABLE          | e.g. 'percent', 'minutes', 'days'                                                                                                                 |
| supporting_data | jsonb NOT NULL         | Raw data points used to generate this insight — allows re-verification                                                                            |
| saved_by_user   | boolean NOT NULL       | default false · user can pin insights                                                                                                             |
| dismissed_at    | timestamptz NULLABLE   | null until dismissed                                                                                                                              |
| generated_at    | timestamptz NOT NULL   | defaultNow()                                                                                                                                      |

Indexes: INDEX(user_id, week_start DESC) · INDEX(user_id, saved_by_user) · UNIQUE(user_id, week_start, insight_type)

**GROUP 8 — FOCUS (1 Table) · Phase 1**

**TABLE: focus_blocks**

Purpose: User-scheduled deep-work windows. Focus blocks turn Tracksy from reactive to proactive — the AI can send a reminder 10 minutes before a block starts, automatically apply domain blocks during the window, and measure adherence afterwards. Note: focus_blocks are proactive scheduling intent. They are distinct from the existing blocked_domains table (permanent blocks) and time_restrictions (passive limits).

| **Column**             | **Type**             | **Notes / Constraints**                                                              |
|------------------------|----------------------|--------------------------------------------------------------------------------------|
| id                     | uuid PK              | defaultRandom()                                                                      |
| user_id                | uuid FK → users      | ON DELETE CASCADE · INDEX                                                            |
| label                  | text NULLABLE        | e.g. 'Morning deep work' · max 100 chars                                             |
| scheduled_start        | timestamptz NOT NULL |                                                                                      |
| scheduled_end          | timestamptz NOT NULL | CHECK scheduled_end \> scheduled_start                                               |
| recurrence             | text NOT NULL        | default 'none' · CHECK IN ('none', 'daily', 'weekdays', 'weekly')                    |
| recurrence_day_of_week | smallint NULLABLE    | 0=Sun–6=Sat · required when recurrence = 'weekly'                                    |
| blocked_categories     | text\[\] NULLABLE    | Category names to auto-block during this window · references site_categories         |
| blocked_domains        | text\[\] NULLABLE    | Additional specific domains to block · cleanDomain() applied                         |
| reminder_sent_at       | timestamptz NULLABLE | Set when the pre-block reminder suggestion is created · prevents duplicate reminders |
| actual_start           | timestamptz NULLABLE | Populated when user clicks Start (or first activity detected in window)              |
| actual_end             | timestamptz NULLABLE | Populated when block time expires or user ends early                                 |
| adherence_score        | smallint NULLABLE    | 0–100 · computed post-block: 100 - (distraction_seconds / window_seconds \* 100)     |
| distraction_seconds    | integer NULLABLE     | Seconds on non-work domains during this block · from daily_activity                  |
| notes                  | text NULLABLE        | User can add a post-block reflection · max 500 chars                                 |
| active                 | boolean NOT NULL     | default true · false = deleted but retained for history                              |
| created_at             | timestamptz NOT NULL | defaultNow()                                                                         |
| updated_at             | timestamptz NOT NULL | defaultNow()                                                                         |

Indexes: INDEX(user_id) · INDEX(user_id, scheduled_start) · INDEX(user_id, active, scheduled_start)

Note: Recurring blocks are expanded into individual rows when the recurrence fires. The parent recurrence_id (self-referencing) can be added in Phase 2 if needed.

**GROUP 9 — NOTIFICATION DELIVERY (1 Table) · Phase 1**

**TABLE: notification_deliveries**

Purpose: Tracks every notification sent, whether it was opened, and what action was taken. Without this table the AI cannot detect notification fatigue (too many ignored nudges), cannot avoid repeating a nudge the user just saw, and cannot learn which notification types drive behaviour change. Retention: hard-prune rows older than config.retention.notificationDeliveryDays.

| **Column**        | **Type**                          | **Notes / Constraints**                                                                                                                  |
|-------------------|-----------------------------------|------------------------------------------------------------------------------------------------------------------------------------------|
| id                | uuid PK                           | defaultRandom()                                                                                                                          |
| user_id           | uuid FK → users                   | ON DELETE CASCADE · INDEX                                                                                                                |
| notification_type | text NOT NULL                     | CHECK IN ('daily_summary', 'goal_at_risk', 'limit_reached', 'focus_reminder', 'streak_milestone', 'weekly_insight', 'focus_block_start') |
| suggestion_id     | uuid NULLABLE FK → ai_suggestions | ON DELETE SET NULL · links delivery to suggestion if originating from AI engine                                                          |
| domain            | text NULLABLE                     | relevant domain if type is domain-specific                                                                                               |
| channel           | text NOT NULL                     | default 'extension' · CHECK IN ('extension', 'push', 'email')                                                                            |
| delivered_at      | timestamptz NOT NULL              | defaultNow()                                                                                                                             |
| opened_at         | timestamptz NULLABLE              | null = not opened                                                                                                                        |
| action_taken      | text NULLABLE                     | CHECK IN ('blocked_site', 'started_pomodoro', 'viewed_goal', 'dismissed', 'none', null)                                                  |
| snooze_count      | smallint NOT NULL                 | default 0 · incremented each time user snoozes this notification                                                                         |

Indexes: INDEX(user_id, delivered_at DESC) · INDEX(user_id, notification_type)

Retention job: DELETE FROM notification_deliveries WHERE delivered_at \< NOW() - INTERVAL '90 days'. Run nightly.

**GROUP 10 — UPDATED user_preferences COLUMNS**

Add the following new columns to the existing user_preferences table in lib/db/schema.ts. All columns have sensible defaults and are nullable where the feature is opt-in.

| **Column**                | **Type**          | **Notes / Constraints**                                              |
|---------------------------|-------------------|----------------------------------------------------------------------|
| ai_suggestions_enabled    | boolean NOT NULL  | default false · master switch for AI nudges · user controls this     |
| suggestion_aggressiveness | smallint NOT NULL | default 3 · CHECK 1–5 · 1=weekly digest only, 5=real-time nudges     |
| preferred_suggestion_time | time NULLABLE     | preferred hour for daily AI digest · null = any time                 |
| max_nudges_per_day        | smallint NOT NULL | default 5 · user-controlled cap · max 20                             |
| quiet_hours_start         | time NULLABLE     | Start of no-notification window · e.g. 22:00                         |
| quiet_hours_end           | time NULLABLE     | End of no-notification window · e.g. 08:00                           |
| preferred_channel         | text NOT NULL     | default 'extension' · CHECK IN ('extension', 'push', 'email')        |
| share_anonymised_data     | boolean NOT NULL  | default false · explicit consent for future aggregate model training |
| goals_dashboard_visible   | boolean NOT NULL  | default true · show goals widget on dashboard                        |
| focus_blocks_enabled      | boolean NOT NULL  | default true · allow focus blocks feature                            |
| wellbeing_enabled         | boolean NOT NULL  | default false · opt-in to daily mood check-ins                       |

**GROUP 11 — SESSION INTENTS (1 Table) · Phase 2**

|                                                                                                                                          |
|------------------------------------------------------------------------------------------------------------------------------------------|
| **▶ PHASE 2** Gated by FEATURE_SESSION_INTENTS=true. Table is created in initial migration but all routes return 403 when flag is false. |

**TABLE: session_intents**

Purpose: An optional one-field intent tag attached to Pomodoro sessions or user-declared work blocks. Provides the AI with ground truth about whether a browsing session was purposeful or distracted. Critically, the AI first tries to infer intent from domain categories — this table captures the corrections and confirms when inference is correct.

| **Column**          | **Type**                             | **Notes / Constraints**                                                                    |
|---------------------|--------------------------------------|--------------------------------------------------------------------------------------------|
| id                  | uuid PK                              | defaultRandom()                                                                            |
| user_id             | uuid FK → users                      | ON DELETE CASCADE · INDEX                                                                  |
| pomodoro_session_id | uuid NULLABLE FK → pomodoro_sessions | ON DELETE SET NULL · links to session if tagged from Pomodoro UI                           |
| focus_block_id      | uuid NULLABLE FK → focus_blocks      | ON DELETE SET NULL · links to focus block if applicable                                    |
| started_at          | timestamptz NOT NULL                 |                                                                                            |
| ended_at            | timestamptz NULLABLE                 |                                                                                            |
| intent_label        | text NOT NULL                        | CHECK IN ('deep_work', 'research', 'learning', 'admin', 'break', 'distracted', 'mixed')    |
| ai_inferred_label   | text NULLABLE                        | What the AI guessed from domain categories before user confirmed                           |
| inference_correct   | boolean NULLABLE                     | null = not yet rated · true/false = user confirmed or corrected AI guess · training signal |
| energy_level        | smallint NULLABLE                    | CHECK 1–5 · optional, shown only when FEATURE_WELLBEING=false (simpler version)            |
| focus_rating        | smallint NULLABLE                    | CHECK 1–5 · post-session optional self-rating                                              |
| notes               | text NULLABLE                        | max 300 chars                                                                              |
| created_at          | timestamptz NOT NULL                 | defaultNow()                                                                               |

Indexes: INDEX(user_id) · INDEX(user_id, started_at DESC) · INDEX(user_id, intent_label)

Add to pomodoro_sessions table: intent_label text NULLABLE, focus_rating smallint NULLABLE CHECK 1-5, notes text NULLABLE.

**GROUP 12 — CALENDAR INTEGRATION (2 Tables) · Phase 2**

|                                                                                                                                                                 |
|-----------------------------------------------------------------------------------------------------------------------------------------------------------------|
| **▶ PHASE 2** Gated by FEATURE_CALENDAR_SYNC=true. Tokens are encrypted at rest — never stored as plain text. Event titles and attendee names are never stored. |

**TABLE: calendar_integrations**

Purpose: Stores OAuth credentials for calendar providers. Enables the AI to know when the user is in a meeting vs. available, turning browsing patterns into contextually accurate observations. CRITICAL: access_token and refresh_token must be AES-256 encrypted before insert. Use a lib/crypto.ts utility (see Section 7).

| **Column**              | **Type**             | **Notes / Constraints**                                              |
|-------------------------|----------------------|----------------------------------------------------------------------|
| id                      | uuid PK              | defaultRandom()                                                      |
| user_id                 | uuid FK → users      | ON DELETE CASCADE · UNIQUE(user_id, provider)                        |
| provider                | text NOT NULL        | CHECK IN ('google', 'outlook', 'ical')                               |
| access_token_encrypted  | text NULLABLE        | AES-256-GCM encrypted · never store plaintext                        |
| refresh_token_encrypted | text NULLABLE        | AES-256-GCM encrypted                                                |
| token_expires_at        | timestamptz NULLABLE |                                                                      |
| calendar_ids            | text\[\] NULLABLE    | Which calendar IDs to sync · user selects during setup               |
| sync_enabled            | boolean NOT NULL     | default true                                                         |
| sync_scope              | text NOT NULL        | default 'busy_free' · CHECK IN ('busy_free') · never full event data |
| last_synced_at          | timestamptz NULLABLE |                                                                      |
| created_at              | timestamptz NOT NULL | defaultNow()                                                         |
| updated_at              | timestamptz NOT NULL | defaultNow()                                                         |

Add to .env.example: CALENDAR_ENCRYPTION_KEY=generate-with-openssl-rand-hex-32

Add to lib/config.ts: calendar.encryptionKey: required('CALENDAR_ENCRYPTION_KEY')

**TABLE: calendar_events**

Purpose: Lightweight cache of upcoming calendar events. Only busy/free status and timing is stored — no event titles, no attendee names, no descriptions. The AI uses this to avoid suggesting focus blocks during meetings, and to understand why a user was distracted at a specific time of day.

| **Column**        | **Type**                        | **Notes / Constraints**                                                                                                       |
|-------------------|---------------------------------|-------------------------------------------------------------------------------------------------------------------------------|
| id                | uuid PK                         | defaultRandom()                                                                                                               |
| user_id           | uuid FK → users                 | ON DELETE CASCADE · INDEX                                                                                                     |
| integration_id    | uuid FK → calendar_integrations | ON DELETE CASCADE                                                                                                             |
| provider_event_id | text NOT NULL                   | External ID for deduplication · UNIQUE(user_id, provider_event_id)                                                            |
| starts_at         | timestamptz NOT NULL            |                                                                                                                               |
| ends_at           | timestamptz NOT NULL            | CHECK ends_at \> starts_at                                                                                                    |
| is_busy           | boolean NOT NULL                | default true · free slots are still stored for context                                                                        |
| event_type        | text NULLABLE                   | CHECK IN ('meeting', 'focus', 'break', 'deadline', 'other') · AI-inferred from duration/time patterns, never from event title |
| created_at        | timestamptz NOT NULL            | defaultNow()                                                                                                                  |
| updated_at        | timestamptz NOT NULL            | defaultNow()                                                                                                                  |

Indexes: INDEX(user_id, starts_at) · INDEX(user_id, starts_at, ends_at)

Retention: DELETE rows where ends_at \< NOW() - INTERVAL '7 days'. No historical calendar data is needed.

**GROUP 13 — WELLBEING (1 Table) · Phase 3**

|                                                                                                                                                                                                                 |
|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| **▶ PHASE 3** Gated by FEATURE_WELLBEING=true AND user_preferences.wellbeing_enabled=true. Requires explicit double opt-in. Excluded from all anonymised data sharing. First table deleted on account deletion. |

**TABLE: wellbeing_checkins**

Purpose: A daily 3-state check-in (😞 😐 😊) that gives the AI emotional context for browsing patterns. Kept deliberately minimal — three questions, three states each, once per day. The AI uses this to avoid making productivity suggestions on days when the user is clearly struggling, and to correlate wellbeing with distraction patterns over time.

| **Column**    | **Type**             | **Notes / Constraints**                                                                             |
|---------------|----------------------|-----------------------------------------------------------------------------------------------------|
| id            | uuid PK              | defaultRandom()                                                                                     |
| user_id       | uuid FK → users      | ON DELETE CASCADE · INDEX                                                                           |
| checked_in_at | timestamptz NOT NULL | defaultNow() · UNIQUE(user_id, DATE(checked_in_at)) — one per day                                   |
| mood          | smallint NOT NULL    | CHECK IN (1,2,3) · 1=struggling, 2=neutral, 3=good · intentionally 3-state not 5 to reduce friction |
| energy        | smallint NOT NULL    | CHECK IN (1,2,3) · 1=exhausted, 2=normal, 3=energised                                               |
| stress        | smallint NOT NULL    | CHECK IN (1,2,3) · 1=high stress, 2=normal, 3=calm                                                  |
| notes         | text NULLABLE        | free text · max 200 chars · optional                                                                |
| prompted_by   | text NOT NULL        | default 'manual' · CHECK IN ('manual', 'pomodoro_end', 'daily_routine', 'focus_block_end')          |

Note: The UNIQUE constraint on (user_id, DATE(checked_in_at)) prevents duplicate same-day check-ins. If a user submits a second check-in on the same day, UPDATE the existing row rather than inserting.

**GROUP 14 — PAGE-LEVEL TRACKING (1 Table) · Phase 3**

|                                                                                                                                                                                                                              |
|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| **▶ PHASE 3** Gated by FEATURE_PAGE_LEVEL_TRACKING=true AND user opt-in. CRITICAL: No URL or path is ever stored on the server. Classification happens on-device inside the Chrome extension before data leaves the browser. |

**TABLE: page_visits**

Purpose: Stores category-only classifications of individual page visits. The extension's service worker runs a lightweight keyword classifier against the page URL before the data is included in a sync payload. Only the inferred category reaches the server — never the URL, path, or query string. This gives the AI sub-domain resolution (the difference between tutorial vs shorts on YouTube) without any URL privacy risk.

| **Column**            | **Type**             | **Notes / Constraints**                                                                                                                          |
|-----------------------|----------------------|--------------------------------------------------------------------------------------------------------------------------------------------------|
| id                    | uuid PK              | defaultRandom()                                                                                                                                  |
| user_id               | uuid FK → users      | ON DELETE CASCADE · INDEX                                                                                                                        |
| domain                | text NOT NULL        | cleaned hostname only                                                                                                                            |
| page_category         | text NOT NULL        | CHECK IN ('tutorial', 'news', 'social_feed', 'product', 'documentation', 'video', 'article', 'tool', 'other') — assigned by on-device classifier |
| classifier_confidence | smallint NULLABLE    | CHECK 0–100 · confidence score from on-device classifier                                                                                         |
| time_seconds          | integer NOT NULL     | seconds on this page                                                                                                                             |
| visited_date          | date NOT NULL        |                                                                                                                                                  |
| created_at            | timestamptz NOT NULL | defaultNow()                                                                                                                                     |

Indexes: INDEX(user_id, visited_date DESC) · INDEX(user_id, domain, page_category)

Retention: After config.retention.pageVisitsDays, aggregate into daily category totals and DELETE individual rows. The aggregated totals can be stored in a page_category_daily_summary view or materialised table.

Extension changes required: Add classifyPageCategory(url: string): string function to extension-sync-service.ts. Uses a keyword map (documented in Section 8). Only include page_visits in sync payload when FEATURE_PAGE_LEVEL_TRACKING is enabled server-side AND the user has opted in.

**SECTION 5 — AI RULE ENGINE SPECIFICATION**

The AI suggestion engine is a deterministic rule-based system implemented in lib/ai/rules.ts. There is no ML model. Each rule is a named function that takes a user's current context and returns a suggestion or null. The engine runs in two modes: real-time (triggered on sync receipt) and batch (run nightly for insights and goal progress).

**5A. Rule Engine Architecture**

|                                                                         |
|-------------------------------------------------------------------------|
| // lib/ai/rules.ts — structure overview                                 |
|                                                                         |
| export interface RuleContext {                                          |
| userId: string                                                          |
| currentDate: string // 'YYYY-MM-DD'                                     |
| currentHour: number // 0–23                                             |
| dayOfWeek: number // 0=Sun                                              |
| todayActivity: DomainActivity\[\]                                       |
| activeGoals: UserGoal\[\]                                               |
| goalProgressToday: GoalProgress\[\]                                     |
| recentSuggestions: AiSuggestion\[\] // last 24h                         |
| activeFocusBlock: FocusBlock \| null                                    |
| upcomingFocusBlock: FocusBlock \| null // starts within reminderMinutes |
| calendarNow: CalendarEvent \| null // ongoing meeting if any            |
| userPrefs: UserPreferences                                              |
| }                                                                       |
|                                                                         |
| export interface SuggestionOutput {                                     |
| ruleId: string                                                          |
| suggestionType: SuggestionType                                          |
| title: string                                                           |
| body: string                                                            |
| ctaLabel: string \| null                                                |
| ctaAction: CtaAction \| null                                            |
| triggerDomain: string \| null                                           |
| triggerCategory: string \| null                                         |
| triggerContext: Record\<string, unknown\>                               |
| }                                                                       |
|                                                                         |
| export type RuleFn = (ctx: RuleContext) =\> SuggestionOutput \| null    |

**5B. Rule Catalogue — Full Specification**

Each rule must be implemented as a named exported function in lib/ai/rules.ts. Rules are evaluated in priority order. If a rule fires, evaluation stops for that trigger event (one suggestion per trigger).

| **Rule ID**              | **Type**             | **Trigger Condition**                                                                                           | **Suggestion Behaviour**                                                                                                      | **Priority** |
|--------------------------|----------------------|-----------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------|--------------|
| FOCUS_BLOCK_REMINDER     | focus_block_reminder | An upcoming focus_block starts within config.focusBlocks.reminderMinutes AND reminder_sent_at IS NULL           | Show: 'Your \[label\] focus block starts in X minutes. Get ready.' CTA: 'Start early'. Set reminder_sent_at.                  | 1 (highest)  |
| IN_MEETING_DISTRACTION   | take_break           | A calendar_event IS CURRENTLY ACTIVE (is_busy=true) AND user has spent \>5 min on social/entertainment category | Show: 'Looks like you are in a meeting — tabs are accumulating. Consider closing them.' No CTA (non-intrusive).               | 2            |
| DAILY_LIMIT_EXCEEDED     | reduce_domain        | A goal of type 'daily_limit' for a domain/category has actual_seconds \>= target_seconds TODAY                  | Show: 'You have hit your \[label\] limit for today (\[domain\]).' CTA: 'Block it now' → ctaAction='block_domain'.             | 3            |
| DAILY_LIMIT_AT_RISK      | reduce_domain        | A daily_limit goal is at \>=80% of target AND it is before 20:00                                                | Show: 'You have used X% of your daily \[domain\] limit. Y minutes remain.' CTA: 'Set a reminder'. Fire once per day per goal. | 4            |
| FOCUS_BLOCK_ACTIVE_DRIFT | reduce_domain        | An active focus_block is ongoing AND user spends \>config.ai.distractionThresholdMinutes on blocked_categories  | Show: 'You are drifting from your \[label\] focus block. \[N\] min on \[category\] so far.' CTA: 'Close those tabs'.          | 5            |
| CONTINUOUS_WORK_BREAK    | take_break           | User has been continuously active (no gap \>5 min) for \>= config.ai.focusThresholdMinutes                      | Show: 'You have been working for \[N\] hours. Taking a short break improves focus.' CTA: 'Start Pomodoro rest'.               | 6            |
| STREAK_AT_RISK           | streak_at_risk       | A streak goal exists AND the user has not yet met the daily requirement AND it is after 18:00                   | Show: 'Your \[N\]-day streak is at risk. You need \[X\] more minutes of \[scope\] today.' CTA: 'View goal'.                   | 7            |
| GOAL_MET_CELEBRATION     | goal_met             | Any goal transitions from not-met to met for today (polled after each sync)                                     | Show: 'Goal met! You kept \[domain\] under \[target\] today. Well done.' No CTA. Fire once per goal per day.                  | 8            |
| WEEKLY_INSIGHT_READY     | weekly_insight       | A new ai_insights row for the current week exists AND has not been shown as a notification                      | Show the insight title and first sentence. CTA: 'View full insight'.                                                          | 9 (lowest)   |

**5C. Rule Engine Guards**

Before any rule fires, the engine must pass all of the following guards. Implement these as a checkGuards(ctx: RuleContext): boolean function called at the start of the evaluate() loop.

- user_preferences.ai_suggestions_enabled must be true.

- The current time must not fall within quiet_hours_start–quiet_hours_end.

- The count of suggestion rows with shown_at \> NOW() - INTERVAL '1 day' must be \< max_nudges_per_day.

- For the specific ruleId: no suggestion row with that ruleId AND outcome IN ('accepted','dismissed') AND shown_at \> NOW() - INTERVAL config.ai.suggestionCooldownHours hours.

- suggestion_aggressiveness must be \>= the rule's minimum aggressiveness level (see table below).

| **Rule ID**              | **Min Aggressiveness Level**     |
|--------------------------|----------------------------------|
| FOCUS_BLOCK_REMINDER     | 1 (always shown if blocks exist) |
| IN_MEETING_DISTRACTION   | 2                                |
| DAILY_LIMIT_EXCEEDED     | 1                                |
| DAILY_LIMIT_AT_RISK      | 2                                |
| FOCUS_BLOCK_ACTIVE_DRIFT | 2                                |
| CONTINUOUS_WORK_BREAK    | 3                                |
| STREAK_AT_RISK           | 2                                |
| GOAL_MET_CELEBRATION     | 1                                |
| WEEKLY_INSIGHT_READY     | 1                                |

**5D. Goal Progress Evaluator — lib/ai/evaluator.ts**

The evaluator is a separate module from the rule engine. It runs as a nightly batch job triggered by a cron schedule. It computes goal_progress rows, generates ai_insights, and posts-processes completed focus_blocks.

evaluateGoals(userId: string, date: string): Promise\<void\>

- For each active user_goal: query daily_activity for the relevant domain/category/total on the given date.

- Compute actual_seconds, determine met boolean, INSERT or REPLACE into goal_progress.

- If a daily_limit goal was exceeded: set met=false. If a daily_minimum was not reached: set met=false.

- For streak goals: query the last target_days rows in goal_progress. If all met=true: streak is alive.

generateWeeklyInsights(userId: string, weekStart: string): Promise\<void\>

- Query daily_activity for the 7-day window and the previous 7-day window.

- Compute: total_seconds delta, top_category_seconds delta, goal adherence rate, peak hour, worst hour.

- For each meaningful change (\>10% delta): generate an ai_insights row of the appropriate insight_type.

- Maximum config.ai.maxWeeklyInsights insights per user per week. Rank by magnitude of delta and keep top N.

evaluateFocusBlock(blockId: string): Promise\<void\>

- After a focus_block ends (actual_end is set OR scheduled_end has passed): query daily_activity for the block's duration.

- Compute distraction_seconds (time on non-work/focus domains). Compute adherence_score = MAX(0, 100 - (distraction_seconds / block_duration_seconds \* 100)).

- UPDATE focus_blocks SET distraction_seconds, adherence_score, actual_end (if not already set).

**SECTION 6 — API ROUTES — FULL SPECIFICATION**

All new routes follow the same conventions as the original 20 routes: Next.js App Router route.ts files, NextResponse.json(), requireAuth() before any DB work, Zod validation on every request body, 422 + issues\[\] on validation failure, feature flag gates returning 403.

**6A. Goals API · /api/goals/\* · \[auth required, gated by FEATURE_GOALS\]**

**GET /api/goals**

Returns all active goals with their current-day and 30-day progress stats.

|                                                                          |
|--------------------------------------------------------------------------|
| Returns: {                                                               |
| goals: Array\<{                                                          |
| id, goalType, scope, domain, category, label, targetSeconds, targetDays, |
| active, startsOn, endsOn,                                                |
| todayProgress: { actualSeconds, met } \| null,                           |
| last30Days: { daysTracked, daysMet, adherenceRate, currentStreak }       |
| }\>                                                                      |
| }                                                                        |

**POST /api/goals**

Create a new goal. Validates goal_type / scope / target combination.

|                                                                                               |
|-----------------------------------------------------------------------------------------------|
| Body: {                                                                                       |
| goalType: 'daily_limit' \| 'weekly_limit' \| 'daily_minimum' \| 'weekly_minimum' \| 'streak', |
| scope: 'domain' \| 'category' \| 'total',                                                     |
| domain?: string, // required if scope='domain'                                                |
| category?: string, // required if scope='category'                                            |
| targetSeconds?: number, // required for non-streak goals                                      |
| targetDays?: number, // required for streak goals                                             |
| label?: string,                                                                               |
| startsOn?: string,                                                                            |
| endsOn?: string                                                                               |
| }                                                                                             |
| Returns: { id, ...goal } Status: 201                                                          |

**PUT /api/goals/:id**

Update a goal. Cannot change goalType or scope — create a new goal instead.

|                                                                                 |
|---------------------------------------------------------------------------------|
| Body: Partial\<{ label, targetSeconds, targetDays, active, endsOn, startsOn }\> |
| Returns: { ok: true, updatedAt: string }                                        |

**DELETE /api/goals/:id**

Soft-delete: set active=false and endsOn=today. Preserves goal_progress history.

|                       |
|-----------------------|
| Returns: { ok: true } |

**GET /api/goals/progress?from=YYYY-MM-DD&to=YYYY-MM-DD**

Returns goal progress rows for the specified date range across all goals.

|                                                                    |
|--------------------------------------------------------------------|
| Returns: {                                                         |
| rows: Array\<{ goalId, date, actualSeconds, targetSeconds, met }\> |
| }                                                                  |

**6B. Focus Blocks API · /api/focus/\* · \[auth required, gated by FEATURE_FOCUS_BLOCKS\]**

**GET /api/focus/blocks**

|                                                                                           |
|-------------------------------------------------------------------------------------------|
| Query: ?from=YYYY-MM-DD&to=YYYY-MM-DD&active=true\|false                                  |
| Returns: Array\<{ id, label, scheduledStart, scheduledEnd, recurrence, blockedCategories, |
| blockedDomains, adherenceScore, distractionSeconds, active }\>                            |

**POST /api/focus/blocks**

|                                                                                           |
|-------------------------------------------------------------------------------------------|
| Body: {                                                                                   |
| label?: string,                                                                           |
| scheduledStart: string, // ISO timestamptz                                                |
| scheduledEnd: string, // ISO timestamptz                                                  |
| recurrence?: 'none' \| 'daily' \| 'weekdays' \| 'weekly',                                 |
| recurrenceDayOfWeek?: number,                                                             |
| blockedCategories?: string\[\],                                                           |
| blockedDomains?: string\[\]                                                               |
| }                                                                                         |
| Validation: scheduledEnd must be \> scheduledStart. scheduledStart must be in the future. |
| Returns: { id, ...block } Status: 201                                                     |

**PATCH /api/focus/blocks/:id**

|                                                                                      |
|--------------------------------------------------------------------------------------|
| Body: Partial\<{ label, scheduledStart, scheduledEnd, recurrence, blockedCategories, |
| blockedDomains, actualStart, actualEnd, notes, active }\>                            |
| Returns: { ok: true }                                                                |

**DELETE /api/focus/blocks/:id**

|                                                    |
|----------------------------------------------------|
| Action: SET active=false. Block history preserved. |
| Returns: { ok: true }                              |

**GET /api/focus/blocks/next**

|                                                                         |
|-------------------------------------------------------------------------|
| Returns the next upcoming focus block for the current user.             |
| Returns: { block: FocusBlock \| null, startsInMinutes: number \| null } |

**6C. AI Suggestions API · /api/ai/\* · \[auth required, gated by FEATURE_AI_SUGGESTIONS\]**

**GET /api/ai/suggestions**

Returns pending (not yet dismissed/accepted/expired) suggestions for the current user. The extension polls this endpoint alongside /api/settings to display nudges in the browser.

|                                                                          |
|--------------------------------------------------------------------------|
| Query: ?status=pending\|all&limit=10                                     |
| Returns: {                                                               |
| suggestions: Array\<{ id, ruleId, suggestionType, title, body, ctaLabel, |
| ctaAction, triggerDomain, shownAt, snoozedUntil }\>                      |
| }                                                                        |

**POST /api/ai/suggestions/evaluate**

Trigger an immediate rule engine evaluation for the current user. Called by the sync endpoint after processing activity data (internal call, not user-facing). Can also be called directly by a background job.

|                                                                                      |
|--------------------------------------------------------------------------------------|
| Body: {} (empty — context is built from DB for the authenticated user)               |
| Returns: { evaluated: number, fired: number, suggestionId: string \| null }          |
| Status: 200                                                                          |
|                                                                                      |
| Note: This route is rate-limited separately to standard sync. Maximum 1 call per     |
| config.sync.flushIntervalMs per user. Subsequent calls within the window return 429. |

**PATCH /api/ai/suggestions/:id**

Record user interaction with a suggestion.

|                                                                                    |
|------------------------------------------------------------------------------------|
| Body: {                                                                            |
| outcome: 'accepted' \| 'dismissed' \| 'snoozed' \| 'ignored',                      |
| snoozeHours?: number, // required if outcome='snoozed'                             |
| feedbackScore?: number, // 1–5                                                     |
| feedbackText?: string                                                              |
| }                                                                                  |
| Actions:                                                                           |
| \- Set dismissed_at / accepted_at based on outcome                                 |
| \- Set snoozed_until = NOW() + snoozeHours if snoozed                              |
| \- Update outcome field                                                            |
| \- If ctaAction='block_domain': INSERT into blocked_domains for the trigger_domain |
| \- If ctaAction='start_pomodoro': INSERT a new pomodoro_sessions row               |
| Returns: { ok: true }                                                              |

**GET /api/ai/insights**

|                                                                                     |
|-------------------------------------------------------------------------------------|
| Query: ?limit=10&saved=true\|false                                                  |
| Returns: Array\<{ id, weekStart, insightType, title, body, metricValue, metricUnit, |
| savedByUser, dismissedAt, generatedAt }\>                                           |

**PATCH /api/ai/insights/:id**

|                                                      |
|------------------------------------------------------|
| Body: { savedByUser?: boolean, dismissed?: boolean } |
| Returns: { ok: true }                                |

**GET /api/ai/settings**

Returns all AI-related user preferences in one call. Equivalent to /api/settings for the AI layer.

|                                   |
|-----------------------------------|
| Returns: {                        |
| aiSuggestionsEnabled: boolean,    |
| suggestionAggressiveness: number, |
| maxNudgesPerDay: number,          |
| quietHoursStart: string \| null,  |
| quietHoursEnd: string \| null,    |
| preferredChannel: string,         |
| wellbeingEnabled: boolean,        |
| shareAnonymisedData: boolean,     |
| goalsDashboardVisible: boolean    |
| }                                 |

**6D. Wellbeing API · /api/wellbeing/\* · \[auth required, gated by FEATURE_WELLBEING + user opt-in\]**

**POST /api/wellbeing/checkins**

|                                                                                                |
|------------------------------------------------------------------------------------------------|
| Gate: config.features.wellbeing AND user_preferences.wellbeing_enabled=true                    |
| Body: { mood: 1\|2\|3, energy: 1\|2\|3, stress: 1\|2\|3, notes?: string, promptedBy?: string } |
| Action: UPSERT on (user_id, DATE(checked_in_at)) — one check-in per day.                       |
| Returns: { id, ...checkin } Status: 201 (created) or 200 (updated existing)                    |

**GET /api/wellbeing/checkins**

|                                                                               |
|-------------------------------------------------------------------------------|
| Query: ?from=YYYY-MM-DD&to=YYYY-MM-DD                                         |
| Returns: Array\<{ id, checkedInAt, mood, energy, stress, promptedBy }\>       |
| Note: notes field is excluded from list view. Fetch individual row for notes. |

**6E. Calendar API · /api/calendar/\* · \[auth required, gated by FEATURE_CALENDAR_SYNC\]**

**POST /api/calendar/connect**

|                                                                                     |
|-------------------------------------------------------------------------------------|
| Body: { provider: 'google' \| 'outlook', authCode: string, redirectUri: string }    |
| Action: Exchange authCode for tokens. Encrypt tokens. INSERT calendar_integrations. |
| Returns: { id, provider, syncEnabled } Status: 201                                  |

**DELETE /api/calendar/connect/:id**

|                                                                              |
|------------------------------------------------------------------------------|
| Action: DELETE calendar_integrations row. DELETE associated calendar_events. |
| Returns: { ok: true }                                                        |

**POST /api/calendar/sync**

|                                                                                      |
|--------------------------------------------------------------------------------------|
| Action: Refresh access token if expired. Fetch next 7 days of events from provider.  |
| Store only: starts_at, ends_at, is_busy, provider_event_id. No titles, no attendees. |
| Returns: { ok: true, eventsUpserted: number }                                        |

**6F. Extended Sync Route · Modifications to Existing /api/sync**

|                                                                                                                                                                         |
|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| **NOTE** The existing POST /api/sync route must be extended, not replaced. Add the following processing steps AFTER step 7 (writeSyncLog) in the original sync handler. |

Step 8 — evaluateGoalsRealTime(): After each sync, for each active goal of type daily_limit or daily_minimum, compute whether the goal is at risk based on updated daily_activity. If at risk, call the rule engine.

Step 9 — triggerRuleEngine(): Call POST /api/ai/suggestions/evaluate internally (via direct function call, not HTTP) for the syncing user. Wrap in try/catch — never let AI evaluation failure cause the sync to fail.

Step 10 — checkFocusBlockStatus(): Query active focus_blocks. If a block is currently active (scheduled_start \<= NOW() \<= scheduled_end) and actual_start IS NULL, set actual_start = NOW().

Step 11 — If body contains page_visits (Phase 3, only when FEATURE_PAGE_LEVEL_TRACKING=true): Validate and INSERT into page_visits table.

**SECTION 7 — LIBRARY FILES — FULL SPECIFICATION**

|                                                                                                                                                                      |
|----------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| **RULE** All new library files live under lib/. No business logic in route files. Route files only: validate input with Zod, call a lib function, return a response. |

**7A. lib/ai/rules.ts**

Implement all 9 rules from Section 5B as exported named functions. Export an evaluate(ctx: RuleContext): SuggestionOutput \| null function that runs guards first, then evaluates rules in priority order, returning the first non-null result.

|                                                                                       |
|---------------------------------------------------------------------------------------|
| // lib/ai/rules.ts — required exports                                                 |
|                                                                                       |
| export function evaluate(ctx: RuleContext): SuggestionOutput \| null                  |
| export function checkGuards(ctx: RuleContext): boolean                                |
| export function buildContext(userId: string, db: DrizzleDB): Promise\<RuleContext\>   |
|                                                                                       |
| // Individual rule functions (all exported for unit testing):                         |
| export function ruleFocusBlockReminder(ctx: RuleContext): SuggestionOutput \| null    |
| export function ruleInMeetingDistraction(ctx: RuleContext): SuggestionOutput \| null  |
| export function ruleDailyLimitExceeded(ctx: RuleContext): SuggestionOutput \| null    |
| export function ruleDailyLimitAtRisk(ctx: RuleContext): SuggestionOutput \| null      |
| export function ruleFocusBlockActiveDrift(ctx: RuleContext): SuggestionOutput \| null |
| export function ruleContinuousWorkBreak(ctx: RuleContext): SuggestionOutput \| null   |
| export function ruleStreakAtRisk(ctx: RuleContext): SuggestionOutput \| null          |
| export function ruleGoalMetCelebration(ctx: RuleContext): SuggestionOutput \| null    |
| export function ruleWeeklyInsightReady(ctx: RuleContext): SuggestionOutput \| null    |

**7B. lib/ai/evaluator.ts**

Implements the batch evaluation functions described in Section 5D.

|                                                                                             |
|---------------------------------------------------------------------------------------------|
| // lib/ai/evaluator.ts — required exports                                                   |
|                                                                                             |
| export async function evaluateGoals(                                                        |
| userId: string,                                                                             |
| date: string,                                                                               |
| db: DrizzleDB                                                                               |
| ): Promise\<void\>                                                                          |
|                                                                                             |
| export async function generateWeeklyInsights(                                               |
| userId: string,                                                                             |
| weekStart: string,                                                                          |
| db: DrizzleDB                                                                               |
| ): Promise\<AiInsight\[\]\>                                                                 |
|                                                                                             |
| export async function evaluateFocusBlock(                                                   |
| blockId: string,                                                                            |
| db: DrizzleDB                                                                               |
| ): Promise\<void\>                                                                          |
|                                                                                             |
| export async function runNightlyBatch(                                                      |
| db: DrizzleDB                                                                               |
| ): Promise\<{ usersProcessed: number, goalsEvaluated: number, insightsGenerated: number }\> |
| // runNightlyBatch iterates all users with active goals and calls evaluateGoals             |
| // and generateWeeklyInsights (only on Mondays for weekly insights).                        |

**7C. lib/crypto.ts**

AES-256-GCM encryption utility for calendar tokens. Required for Phase 2 calendar integration.

|                                                                                         |
|-----------------------------------------------------------------------------------------|
| // lib/crypto.ts                                                                        |
| // Uses Node.js crypto module — no npm dependency.                                      |
|                                                                                         |
| import { createCipheriv, createDecipheriv, randomBytes } from 'crypto'                  |
| import { config } from '@/lib/config'                                                   |
|                                                                                         |
| const ALGORITHM = 'aes-256-gcm'                                                         |
| const IV_LENGTH = 12 // 96-bit IV for GCM                                               |
| const TAG_LENGTH = 16 // 128-bit auth tag                                               |
|                                                                                         |
| export function encrypt(plaintext: string): string {                                    |
| const key = Buffer.from(config.calendar.encryptionKey, 'hex')                           |
| const iv = randomBytes(IV_LENGTH)                                                       |
| const cipher = createCipheriv(ALGORITHM, key, iv)                                       |
| const encrypted = Buffer.concat(\[cipher.update(plaintext, 'utf8'), cipher.final()\])   |
| const tag = cipher.getAuthTag()                                                         |
| // Return: iv(hex) + ':' + tag(hex) + ':' + ciphertext(hex)                             |
| return \[iv.toString('hex'), tag.toString('hex'), encrypted.toString('hex')\].join(':') |
| }                                                                                       |
|                                                                                         |
| export function decrypt(ciphertext: string): string {                                   |
| const \[ivHex, tagHex, encHex\] = ciphertext.split(':')                                 |
| const key = Buffer.from(config.calendar.encryptionKey, 'hex')                           |
| const iv = Buffer.from(ivHex!, 'hex')                                                   |
| const tag = Buffer.from(tagHex!, 'hex')                                                 |
| const enc = Buffer.from(encHex!, 'hex')                                                 |
| const decipher = createDecipheriv(ALGORITHM, key, iv)                                   |
| decipher.setAuthTag(tag)                                                                |
| return decipher.update(enc) + decipher.final('utf8')                                    |
| }                                                                                       |

**7D. lib/ai/page-classifier.ts**

Keyword-based URL category classifier. This file has two roles: (1) a server-side version used to validate categories on sync receipt, and (2) a bundled version exported for use in extension-sync-service.ts for on-device classification.

|                                                                                                |
|------------------------------------------------------------------------------------------------|
| // lib/ai/page-classifier.ts                                                                   |
| // On-device classification — no URL leaves the browser.                                       |
|                                                                                                |
| const CATEGORY_PATTERNS: Record\<string, RegExp\[\]\> = {                                      |
| tutorial: \[/\\tutorial/, /\\course/, /\\learn/, /\\how-to/, /watch\\.\*v=.\*learn/i\],        |
| documentation: \[/\\docs?/, /\\api/, /\\reference/, /developer\\/\],                           |
| social_feed: \[/\\feed/, /\\timeline/, /\\home\$/, /twitter\\com\\home/, /reddit\\com\\?\$/\], |
| news: \[/\\news/, /\\article/, /\\(politics\|world\|business\|sport)/\],                       |
| video: \[/youtube\\com\\watch/, /\\shorts/, /vimeo\\com\\\d+/\],                               |
| product: \[/\\product/, /\\shop/, /\\cart/, /\\checkout/, /amazon\\/\],                        |
| tool: \[/\\(app\|dashboard\|console\|admin\|workspace)/, /figma\\com/, /notion\\so/\],         |
| }                                                                                              |
|                                                                                                |
| export function classifyPageCategory(                                                          |
| url: string,                                                                                   |
| confidence = true                                                                              |
| ): { category: string, confidence: number } {                                                  |
| try {                                                                                          |
| const parsed = new URL(url.startsWith('http') ? url : 'https://' + url)                        |
| const path = parsed.pathname + parsed.search                                                   |
| for (const \[category, patterns\] of Object.entries(CATEGORY_PATTERNS)) {                      |
| for (const pattern of patterns) {                                                              |
| if (pattern.test(path)) {                                                                      |
| return { category, confidence: 85 }                                                            |
| }                                                                                              |
| }                                                                                              |
| }                                                                                              |
| return { category: 'other', confidence: 50 }                                                   |
| } catch {                                                                                      |
| return { category: 'other', confidence: 0 }                                                    |
| }                                                                                              |
| }                                                                                              |

**7E. lib/validators/index.ts — Additions**

Add the following Zod schemas to the existing validators file.

|                                                                                                      |
|------------------------------------------------------------------------------------------------------|
| // Add to lib/validators/index.ts                                                                    |
|                                                                                                      |
| export const CreateGoalSchema = z.object({                                                           |
| goalType: z.enum(\['daily_limit','weekly_limit','daily_minimum','weekly_minimum','streak'\]),        |
| scope: z.enum(\['domain','category','total'\]),                                                      |
| domain: z.string().optional(),                                                                       |
| category: z.enum(\['work','social','news','entertainment','shopping','health','other'\]).optional(), |
| targetSeconds: z.number().int().positive().optional(),                                               |
| targetDays: z.number().int().min(1).optional(),                                                      |
| label: z.string().max(100).optional(),                                                               |
| startsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}\$/).optional(),                                       |
| endsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}\$/).optional(),                                         |
| }).refine(data =\> {                                                                                 |
| if (data.scope === 'domain' && !data.domain) return false                                            |
| if (data.scope === 'category' && !data.category) return false                                        |
| if (data.goalType === 'streak' && !data.targetDays) return false                                     |
| if (data.goalType !== 'streak' && !data.targetSeconds) return false                                  |
| return true                                                                                          |
| }, { message: 'targetSeconds required for non-streak goals; domain required for domain scope' })     |
|                                                                                                      |
| export const CreateFocusBlockSchema = z.object({                                                     |
| label: z.string().max(100).optional(),                                                               |
| scheduledStart: z.string().datetime(),                                                               |
| scheduledEnd: z.string().datetime(),                                                                 |
| recurrence: z.enum(\['none','daily','weekdays','weekly'\]).default('none'),                          |
| recurrenceDayOfWeek: z.number().min(0).max(6).optional(),                                            |
| blockedCategories: z.array(z.string()).optional(),                                                   |
| blockedDomains: z.array(z.string()).optional(),                                                      |
| }).refine(data =\> new Date(data.scheduledEnd) \> new Date(data.scheduledStart),                     |
| { message: 'scheduledEnd must be after scheduledStart' }                                             |
| )                                                                                                    |
|                                                                                                      |
| export const SuggestionOutcomeSchema = z.object({                                                    |
| outcome: z.enum(\['accepted','dismissed','snoozed','ignored'\]),                                     |
| snoozeHours: z.number().min(1).max(24).optional(),                                                   |
| feedbackScore: z.number().min(1).max(5).optional(),                                                  |
| feedbackText: z.string().max(500).optional(),                                                        |
| })                                                                                                   |
|                                                                                                      |
| export const WellbeingCheckinSchema = z.object({                                                     |
| mood: z.union(\[z.literal(1), z.literal(2), z.literal(3)\]),                                         |
| energy: z.union(\[z.literal(1), z.literal(2), z.literal(3)\]),                                       |
| stress: z.union(\[z.literal(1), z.literal(2), z.literal(3)\]),                                       |
| notes: z.string().max(200).optional(),                                                               |
| promptedBy: z.enum(\['manual','pomodoro_end','daily_routine','focus_block_end'\]).default('manual'), |
| })                                                                                                   |

**SECTION 8 — EXTENSION SYNC SERVICE ADDITIONS**

The following additions are required in extension-sync-service.ts. Do not modify any existing function. Add new exported functions and extend the flush payload.

**8A. New Chrome Storage Keys**

The following new keys are used by the sync service. Add to the list of known keys:

| **Chrome Key**           | **Type**      | **Purpose**                                                              |
|--------------------------|---------------|--------------------------------------------------------------------------|
| wt_pending_suggestions   | string (JSON) | Cache of pending AI suggestions fetched from server                      |
| wt_goals_ts              | string (ISO)  | Last-known goals updatedAt — mirrors wt_settings_ts pattern              |
| wt_active_focus_block    | string (JSON) | Currently active focus block { id, label, scheduledEnd, blockedDomains } |
| wt_page_tracking_enabled | boolean       | Whether page-level tracking is enabled (synced from server prefs)        |

**8B. pollSuggestions() — New Polling Function**

Add a suggestions polling loop alongside the existing settings poll. Runs every 60 seconds when ai_suggestions_enabled is true.

|                                                                                                |
|------------------------------------------------------------------------------------------------|
| // Poll for pending suggestions — runs every settingsPollIntervalMs                            |
| async function pollSuggestions(): Promise\<void\> {                                            |
| const resp = await apiFetch('/api/ai/suggestions?status=pending&limit=5')                      |
| if (!resp.ok) return                                                                           |
| const { suggestions } = await resp.json()                                                      |
| await chrome.storage.local.set({ wt_pending_suggestions: JSON.stringify(suggestions) })        |
| // Notify popup/background to show nudge if suggestions.length \> 0                            |
| if (suggestions.length \> 0) {                                                                 |
| chrome.runtime.sendMessage({ type: 'WTS_SUGGESTION_AVAILABLE', suggestion: suggestions\[0\] }) |
| }                                                                                              |
| }                                                                                              |

**8C. recordPageVisit() — Phase 3**

Called from the extension's tab change handler ONLY when FEATURE_PAGE_LEVEL_TRACKING is enabled server-side. Classifies the URL on-device before buffering.

|                                                                                                         |
|---------------------------------------------------------------------------------------------------------|
| // New buffer alongside existing pendingDaily and pendingIntervals                                      |
| const pendingPageVisits: Array\<{                                                                       |
| domain: string                                                                                          |
| pageCategory: string                                                                                    |
| classifierConfidence: number                                                                            |
| timeSeconds: number                                                                                     |
| visitedDate: string                                                                                     |
| }\> = \[\]                                                                                              |
|                                                                                                         |
| export function recordPageVisit(url: string, domain: string, timeSeconds: number, date: string): void { |
| if (!pageTrackingEnabled) return                                                                        |
| const { category, confidence } = classifyPageCategory(url)                                              |
| // NEVER store url — only category                                                                      |
| pendingPageVisits.push({ domain, pageCategory: category,                                                |
| classifierConfidence: confidence, timeSeconds, visitedDate: date })                                     |
| }                                                                                                       |

**8D. Flush Payload Extension**

Extend the existing flush payload in the sync service to include page_visits when enabled. Add to the payload object inside the flush loop:

|                                                                |
|----------------------------------------------------------------|
| // Add to flush payload — only when page tracking is enabled   |
| ...(pageTrackingEnabled && snapshot.pageVisits.length \> 0 ? { |
| pageVisits: snapshot.pageVisits.map(v =\> ({                   |
| domain: v.domain,                                              |
| pageCategory: v.pageCategory,                                  |
| classifierConfidence: v.classifierConfidence,                  |
| timeSeconds: v.timeSeconds,                                    |
| visitedDate: v.visitedDate                                     |
| }))                                                            |
| } : {}),                                                       |

**8E. Settings Poll Extension**

Add the following mappings to the existing settings poll handler in the applySettings() function inside extension-sync-service.ts:

|                                                                                                                |
|----------------------------------------------------------------------------------------------------------------|
| // Add after existing settings mappings:                                                                       |
|                                                                                                                |
| // AI preferences                                                                                              |
| if (data.preferences?.aiSuggestionsEnabled !== undefined) {                                                    |
| updates\['wt_ai_enabled'\] = data.preferences.aiSuggestionsEnabled                                             |
| }                                                                                                              |
|                                                                                                                |
| // Page tracking opt-in state                                                                                  |
| if (data.preferences?.pageLevelTrackingEnabled !== undefined) {                                                |
| updates\['wt_page_tracking_enabled'\] = data.preferences.pageLevelTrackingEnabled                              |
| pageTrackingEnabled = data.preferences.pageLevelTrackingEnabled                                                |
| }                                                                                                              |
|                                                                                                                |
| // Active focus block for extension-side blocking                                                              |
| if (data.activeFocusBlock !== undefined) {                                                                     |
| updates\['wt_active_focus_block'\] = JSON.stringify(data.activeFocusBlock)                                     |
| // Apply blocked domains from focus block to extension block list                                              |
| if (data.activeFocusBlock?.blockedDomains) {                                                                   |
| const existing = await chrome.storage.local.get('black_list')                                                  |
| const merged = \[...new Set(\[...(existing.black_list \|\| \[\]), ...data.activeFocusBlock.blockedDomains\])\] |
| updates\['black_list'\] = merged                                                                               |
| }                                                                                                              |
| }                                                                                                              |

**SECTION 9 — DASHBOARD UI — NEW PAGES & COMPONENTS**

Dark-mode-first. All new pages follow the same conventions as the original dashboard: React Server Components for data fetching, 'use client' only for interactive elements. config.app.name never hardcoded. All feature-gated pages return null (or redirect to /dashboard) when the relevant flag is false.

**9A. New Sidebar Navigation Items**

Add the following items to components/layout/Sidebar.tsx, between Analytics and Settings:

- Goals — links to /goals — show goal streak badge (e.g. 🔥 7) if streak \> 0

- Focus — links to /focus — show 'Active' pill if a focus block is currently running

In the Settings sub-navigation, add:

- AI Settings — links to /settings/ai

In the Account page section, ensure a Data & Privacy section links to /account/privacy where all AI data toggles live.

**9B. /goals — Goals Dashboard Page**

Data: GET /api/goals, GET /api/goals/progress?from=\[30 days ago\]&to=\[today\]

Layout:

- Row 1: Summary cards (Active Goals, Goals Met Today, Current Best Streak, Overall Adherence Rate 30d)

- Row 2: Goal cards list. Each card: goal label, scope badge (domain/category/total), daily progress bar (actual vs target), 7-day mini chart of met/not-met days, Edit and Delete actions.

- Row 3: Add Goal form (inline, collapsed by default). Fields: goal type selector, scope selector, domain/category input (conditional), target input with unit (minutes or days), optional label, optional date range.

- Empty state: Friendly prompt — 'Set your first goal to start getting personalised suggestions.'

**9C. /focus — Focus Blocks Page**

Data: GET /api/focus/blocks?from=\[today\]&to=\[30 days ahead\], GET /api/focus/blocks/next

Layout:

- Active block banner (shown when a block is currently running): label, end time countdown, adherence score so far, 'End early' button.

- Upcoming blocks list: scheduled time, label, recurrence badge, blocked domains/categories tags, Edit and Delete actions.

- Past blocks table (last 14 days): date, label, adherence score as colour-coded badge (green \>80, amber 50–80, red \<50), distraction seconds, notes.

- Add Block button: opens a modal with fields for label, start/end time picker, recurrence selector, domain/category multi-select for blocking.

**9D. /ai — AI Insights & Suggestions Page**

Data: GET /api/ai/insights, GET /api/ai/suggestions?status=all&limit=50

Layout:

- This Week's Insights section: card grid (max config.ai.maxWeeklyInsights cards). Each card: insight type icon, title, body, metric, Save and Dismiss actions.

- Suggestion History table: columns: date, rule triggered, suggestion shown, outcome badge (accepted/dismissed/snoozed/ignored), effectiveness (post_outcome_seconds — lower is better for distraction rules). Sort by date DESC.

- AI Performance summary (bottom): acceptance rate, average post-action effectiveness, most effective rule, most ignored rule. Show 'Not enough data yet' if fewer than 10 suggestion rows exist.

**9E. /settings/ai — AI Settings Page**

This page is the AI's control panel. Every data collection toggle is here with a plain-English description of what it does and a link to the privacy policy.

Sections:

- AI Suggestions: master enable toggle, aggressiveness slider (1–5, labelled 'Weekly digest' to 'Real-time nudges'), max nudges per day (number input), quiet hours start/end (time pickers).

- Goals: toggle goals dashboard widget visibility.

- Focus Blocks: toggle focus blocks feature. When disabled, existing blocks are preserved but no new reminders fire.

- Session Intents (Phase 2, hidden if FEATURE_SESSION_INTENTS=false): toggle with description: 'Tag your Pomodoro sessions with an intent to help the AI understand what you were trying to do.'

- Calendar Sync (Phase 2, hidden if FEATURE_CALENDAR_SYNC=false): Connect/Disconnect buttons per provider. Show last synced time. Privacy note: only busy/free times are stored.

- Daily Wellbeing Check-in (Phase 3, hidden if FEATURE_WELLBEING=false): enable toggle with prominent opt-in consent text.

- Page-Level Tracking (Phase 3, hidden if FEATURE_PAGE_LEVEL_TRACKING=false): enable toggle with explicit consent modal on first enable. Explains on-device classification.

- What the AI knows about you: expandable section showing user_behaviour_profile values (if populated) in plain English.

- Delete my AI data: button that calls DELETE /api/account/ai-data — deletes ai_suggestions, ai_insights, goal_progress, wellbeing_checkins, page_visits, session_intents.

**9F. Dashboard Page Additions · app/(dashboard)/dashboard/page.tsx**

Add to the existing dashboard page (do not replace existing content):

- Goals Progress Widget (below existing StatCards, visible if goals_dashboard_visible=true and at least one active goal exists): shows today's progress for each active goal as a compact progress bar. Link to /goals for full view.

- Active Focus Block Banner: if a focus block is currently active, show a prominent banner at the top of the dashboard: 'Focus block active: \[label\] — ends at \[time\]. Keep going!'

- Pending Suggestion Card: if ai_suggestions_enabled=true and a pending suggestion exists, show it as a dismissable card between StatCards and the site list. Include Accept/Dismiss/Snooze actions.

**9G. New Components**

| **Component File**                      | **Purpose**                                                             |
|-----------------------------------------|-------------------------------------------------------------------------|
| components/goals/GoalCard.tsx           | Goal summary card with progress bar and 7-day history dots              |
| components/goals/GoalForm.tsx           | Add/edit goal form with conditional fields based on goal type and scope |
| components/goals/GoalProgressBar.tsx    | Animated progress bar: green \< 80%, amber 80–100%, red \> 100%         |
| components/focus/FocusBlockCard.tsx     | Focus block schedule card with status badge                             |
| components/focus/FocusBlockModal.tsx    | Create/edit focus block modal with date/time and domain pickers         |
| components/focus/ActiveBlockBanner.tsx  | Top-of-dashboard banner for currently running focus block               |
| components/ai/SuggestionCard.tsx        | Dismissable suggestion card with CTA button, snooze, and feedback       |
| components/ai/InsightCard.tsx           | Weekly AI insight card with save and dismiss actions                    |
| components/ai/AIPerformanceSummary.tsx  | Acceptance rate, effectiveness, most/least effective rules              |
| components/wellbeing/CheckinWidget.tsx  | 3-button mood/energy/stress check-in widget (emoji-based)               |
| components/wellbeing/WellbeingChart.tsx | Line chart of mood/energy/stress over time — recharts                   |

**SECTION 10 — BACKGROUND JOBS & SCHEDULED TASKS**

Implement a lib/jobs/scheduler.ts module that exports a registerJobs() function. Call registerJobs() from a Next.js instrumentation.ts file (App Router pattern). Each job uses setInterval or a cron library. Jobs must be idempotent.

| **Job Name**                | **Schedule**              | **Function Called**                                                   | **Description**                                                            |
|-----------------------------|---------------------------|-----------------------------------------------------------------------|----------------------------------------------------------------------------|
| evaluateGoalsNightly        | Daily at 00:05 UTC        | evaluator.runNightlyBatch()                                           | Compute goal_progress for yesterday for all users with active goals        |
| generateWeeklyInsights      | Every Monday at 01:00 UTC | evaluator.generateWeeklyInsights() per user                           | Generate ai_insights rows for the completed week                           |
| pruneNotificationDeliveries | Daily at 02:00 UTC        | DELETE WHERE delivered_at \< NOW() - INTERVAL retention_days          | Prune old notification_delivery rows                                       |
| pruneAISuggestions          | Daily at 02:15 UTC        | DELETE non-accepted WHERE shown_at \< NOW() - INTERVAL retention_days | Prune old suggestion rows                                                  |
| prunePageVisits             | Daily at 02:30 UTC        | DELETE WHERE created_at \< NOW() - INTERVAL retention_days            | Prune page_visit rows past retention window                                |
| syncCalendars               | Every 30 minutes          | POST /api/calendar/sync per enabled integration                       | Refresh calendar event cache for users with active calendar integrations   |
| evaluateFocusBlocks         | Every 5 minutes           | evaluator.evaluateFocusBlock() for recently ended blocks              | Compute adherence scores for focus blocks that ended in the last 5 minutes |

|                                                                                                                                                                                                                |
|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| **⚠ IMPORTANT** Jobs must never run in the Next.js edge runtime. Use the Node.js runtime only. In instrumentation.ts, guard registerJobs() with: if (process.env.NEXT_RUNTIME === 'nodejs') { registerJobs() } |

**SECTION 11 — UPDATED PROJECT FILE STRUCTURE**

The following paths are added to the existing file structure from the original build prompt. Only additions are listed — the original structure is unchanged.

|                                                                 |
|-----------------------------------------------------------------|
| tracksy/                                                        |
| ├─ app/                                                         |
| │ ├─ (dashboard)/                                               |
| │ │ ├─ goals/                                                   |
| │ │ │ └─ page.tsx ← Goals dashboard                             |
| │ │ ├─ focus/                                                   |
| │ │ │ └─ page.tsx ← Focus blocks management                     |
| │ │ ├─ ai/                                                      |
| │ │ │ └─ page.tsx ← AI insights & suggestion history            |
| │ │ └─ settings/                                                |
| │ │ └─ ai/page.tsx ← AI settings & privacy controls             |
| │ └─ api/                                                       |
| │ ├─ goals/                                                     |
| │ │ ├─ route.ts ← GET, POST                                     |
| │ │ ├─ \[id\]/route.ts ← PUT, DELETE                            |
| │ │ └─ progress/route.ts ← GET goal_progress                    |
| │ ├─ focus/                                                     |
| │ │ ├─ blocks/                                                  |
| │ │ │ ├─ route.ts ← GET, POST                                   |
| │ │ │ ├─ next/route.ts ← GET next upcoming block                |
| │ │ │ └─ \[id\]/route.ts ← PATCH, DELETE                        |
| │ ├─ ai/                                                        |
| │ │ ├─ suggestions/                                             |
| │ │ │ ├─ route.ts ← GET pending                                 |
| │ │ │ ├─ evaluate/route.ts ← POST trigger evaluation            |
| │ │ │ └─ \[id\]/route.ts ← PATCH outcome                        |
| │ │ ├─ insights/                                                |
| │ │ │ ├─ route.ts ← GET insights                                |
| │ │ │ └─ \[id\]/route.ts ← PATCH save/dismiss                   |
| │ │ └─ settings/route.ts ← GET AI settings                      |
| │ ├─ wellbeing/                                                 |
| │ │ └─ checkins/route.ts ← GET, POST                            |
| │ └─ calendar/                                                  |
| │ ├─ connect/route.ts ← POST OAuth exchange                     |
| │ ├─ connect/\[id\]/route.ts ← DELETE disconnect                |
| │ └─ sync/route.ts ← POST trigger sync                          |
| ├─ components/                                                  |
| │ ├─ goals/                                                     |
| │ │ ├─ GoalCard.tsx                                             |
| │ │ ├─ GoalForm.tsx                                             |
| │ │ └─ GoalProgressBar.tsx                                      |
| │ ├─ focus/                                                     |
| │ │ ├─ FocusBlockCard.tsx                                       |
| │ │ ├─ FocusBlockModal.tsx                                      |
| │ │ └─ ActiveBlockBanner.tsx                                    |
| │ ├─ ai/                                                        |
| │ │ ├─ SuggestionCard.tsx                                       |
| │ │ ├─ InsightCard.tsx                                          |
| │ │ └─ AIPerformanceSummary.tsx                                 |
| │ └─ wellbeing/                                                 |
| │ ├─ CheckinWidget.tsx                                          |
| │ └─ WellbeingChart.tsx                                         |
| ├─ lib/                                                         |
| │ ├─ ai/                                                        |
| │ │ ├─ rules.ts ← Rule engine (9 rules)                         |
| │ │ ├─ evaluator.ts ← Batch evaluator & insight generator       |
| │ │ └─ page-classifier.ts ← On-device URL classifier            |
| │ ├─ crypto.ts ← AES-256-GCM for calendar tokens                |
| │ └─ jobs/                                                      |
| │ └─ scheduler.ts ← Background job registration                 |
| └─ instrumentation.ts ← Next.js instrumentation (job bootstrap) |

**SECTION 12 — IMPLEMENTATION RULES — AI LAYER**

These rules extend the original 12 implementation rules from the Master Build Prompt. All original rules still apply.

**Rule 13 — Feature Flag Every AI Route**

|                                                                                                  |
|--------------------------------------------------------------------------------------------------|
| // Pattern for all AI, Goals, Focus, Wellbeing, and Calendar routes:                             |
| if (!config.features.aiSuggestions) {                                                            |
| return NextResponse.json({ error: 'AI suggestions are disabled' }, { status: 403 })              |
| }                                                                                                |
| // Additionally check user-level opt-in where required:                                          |
| const prefs = await getUserPreferences(userId, db)                                               |
| if (!prefs.aiSuggestionsEnabled) {                                                               |
| return NextResponse.json({ error: 'AI suggestions not enabled for this user' }, { status: 403 }) |
| }                                                                                                |

**Rule 14 — AI Evaluation Never Blocks Sync**

The rule engine evaluation called from /api/sync must be wrapped in a try/catch that silently swallows all errors. A bug in the AI layer must never cause a sync to fail. The sync response must always return ok: true if the data write succeeded, regardless of AI evaluation outcome.

|                                                                  |
|------------------------------------------------------------------|
| // In /api/sync route, after writeSyncLog():                     |
| try {                                                            |
| await triggerRuleEngine(userId, db)                              |
| } catch (err) {                                                  |
| console.error('\[ai\] Rule engine failed during sync:', err)     |
| // Do not rethrow — sync success is independent of AI evaluation |
| }                                                                |

**Rule 15 — cleanDomain() on All Goal and Focus Block Domain Fields**

Apply cleanDomain() to every domain value before inserting into user_goals.domain, focus_blocks.blocked_domains, and session_intents (when a domain is referenced). This is identical to the original Rule 3 and applies to all new tables.

**Rule 16 — Calendar Tokens Never in Plain Text**

access_token and refresh_token for calendar integrations must always be encrypted using lib/crypto.ts before INSERT or UPDATE. They must always be decrypted after SELECT before use. Never log, return in API responses, or store in any cache.

**Rule 17 — Wellbeing Is the First Thing Deleted**

The DELETE /api/account route (account deletion) must delete wellbeing_checkins FIRST, before any other table, in its own transaction. Document this in the route file with a comment.

**Rule 18 — Page Classifier Runs on Device — Never on Server**

The server must never receive raw URLs in the page_visits payload. The Zod schema for page_visits in the sync body must NOT include a url field. If a url field appears in an incoming payload, strip it silently before validation. Only domain, page_category, classifier_confidence, time_seconds, and visited_date are permitted.

**Rule 19 — Goal Progress is Append-Only**

Never UPDATE a goal_progress row. If a goal's daily result changes (e.g. daily_activity is re-synced with higher values), DELETE the existing row and INSERT a new one. This preserves the integrity of the audit trail.

**Rule 20 — Suggestion Cooldown is Per-Rule, Not Global**

The AI suggestion cooldown (config.ai.suggestionCooldownHours) applies per rule_id, not globally. A user who dismisses a DAILY_LIMIT_AT_RISK suggestion can still immediately receive a FOCUS_BLOCK_REMINDER. The cooldown query must filter by rule_id.

**Rule 21 — Weekly Insights Are Generated, Not Queried**

The generateWeeklyInsights() nightly job writes to ai_insights. Dashboard routes read from ai_insights. Routes must never compute insights on the fly from raw data — always read from the pre-generated rows. If no insight rows exist for the current week, show an appropriate empty state.

**Rule 22 — All New Timestamps in UTC**

Identical to the original Rule 9. All focus_block scheduled times, calendar event times, and suggestion timestamps are stored in UTC. Client-side rendering converts to user.timezone using Intl.DateTimeFormat.

**SECTION 13 — COMPLETE FILE CHECKLIST**

Build ALL files. No stubs. No TODO comments. No placeholder functions. This checklist covers additions only — the original Section 12 checklist must also be completed in full.

**Config & Schema**

- lib/config.ts — add all new environment variable bindings from Section 3B

- lib/db/schema.ts — add all 12 new tables and all updated column additions to existing tables

- .env.example — add all new variables from Section 3A

**Core Library**

- lib/ai/rules.ts — full rule engine with all 9 rules, checkGuards(), buildContext(), evaluate()

- lib/ai/evaluator.ts — evaluateGoals(), generateWeeklyInsights(), evaluateFocusBlock(), runNightlyBatch()

- lib/ai/page-classifier.ts — classifyPageCategory() with all category patterns

- lib/crypto.ts — encrypt() and decrypt() using AES-256-GCM

- lib/jobs/scheduler.ts — all 7 scheduled jobs from Section 10

- lib/validators/index.ts — add CreateGoalSchema, CreateFocusBlockSchema, SuggestionOutcomeSchema, WellbeingCheckinSchema

- instrumentation.ts — registerJobs() bootstrap guarded by NEXT_RUNTIME check

**API Routes**

- app/api/goals/route.ts

- app/api/goals/\[id\]/route.ts

- app/api/goals/progress/route.ts

- app/api/focus/blocks/route.ts

- app/api/focus/blocks/next/route.ts

- app/api/focus/blocks/\[id\]/route.ts

- app/api/ai/suggestions/route.ts

- app/api/ai/suggestions/evaluate/route.ts

- app/api/ai/suggestions/\[id\]/route.ts

- app/api/ai/insights/route.ts

- app/api/ai/insights/\[id\]/route.ts

- app/api/ai/settings/route.ts

- app/api/wellbeing/checkins/route.ts

- app/api/calendar/connect/route.ts

- app/api/calendar/connect/\[id\]/route.ts

- app/api/calendar/sync/route.ts

- app/api/account/route.ts — MODIFY: add wellbeing_checkins delete step first

- app/api/sync/route.ts — MODIFY: add Steps 8–11 after writeSyncLog()

- app/api/settings/route.ts — MODIFY: add activeFocusBlock to GET response

**Dashboard Pages**

- app/(dashboard)/goals/page.tsx

- app/(dashboard)/focus/page.tsx

- app/(dashboard)/ai/page.tsx

- app/(dashboard)/settings/ai/page.tsx

- app/(dashboard)/dashboard/page.tsx — MODIFY: add Goals widget, Active Block banner, Suggestion card

- app/(dashboard)/account/page.tsx — MODIFY: add 'Delete AI data' button in Danger Zone

**Components**

- components/goals/GoalCard.tsx

- components/goals/GoalForm.tsx

- components/goals/GoalProgressBar.tsx

- components/focus/FocusBlockCard.tsx

- components/focus/FocusBlockModal.tsx

- components/focus/ActiveBlockBanner.tsx

- components/ai/SuggestionCard.tsx

- components/ai/InsightCard.tsx

- components/ai/AIPerformanceSummary.tsx

- components/wellbeing/CheckinWidget.tsx

- components/wellbeing/WellbeingChart.tsx

- components/layout/Sidebar.tsx — MODIFY: add Goals, Focus, and AI nav items

**Extension**

- extension-sync-service.ts — MODIFY: add pollSuggestions(), recordPageVisit(), page_visits flush, settings poll extensions from Section 8

**README**

- README.md — MODIFY: add AI layer setup section, CALENDAR_ENCRYPTION_KEY generation, phase feature flag explanations, FEATURE_GOALS / FEATURE_AI_SUGGESTIONS / FEATURE_FOCUS_BLOCKS instructions

**SECTION 14 — BUILD ORDER & START HERE**

Execute in this order. Do not skip steps. Do not build Phase 2 or Phase 3 tables and routes until Phase 1 is working end-to-end.

11. Re-read the original Tracksy Master Build Prompt (Final) Sections 4, 7, and 11 to refresh context on the existing schema conventions and sync rules.

12. Add all new environment variables (Section 3A) to .env.example. Add all new config bindings (Section 3B) to lib/config.ts.

13. Add all 12 new tables to lib/db/schema.ts. Run drizzle-kit generate. Run bun lib/db/migrate.ts. Verify all 32 tables exist in your database.

14. Add new columns to user_preferences (Section 4, GROUP 10). Run migration.

15. Build lib/crypto.ts (Section 7C). Test encrypt/decrypt round-trip with a dummy string.

16. Build lib/ai/page-classifier.ts (Section 7D). Test classifyPageCategory() with a variety of URLs.

17. Build lib/validators/index.ts additions (Section 7E). Run typecheck.

18. Build lib/ai/rules.ts (Section 7A). Build lib/ai/evaluator.ts (Section 7B). All functions must have no TODO stubs.

19. Build all Phase 1 API routes in this order: /api/goals, /api/focus/blocks, /api/ai/suggestions, /api/ai/insights, /api/ai/settings.

20. Modify /api/sync/route.ts to add Steps 8–11 (Section 6F). Wrap AI evaluation in try/catch per Rule 14.

21. Modify /api/settings/route.ts to include activeFocusBlock in GET response.

22. Build lib/jobs/scheduler.ts (Section 10). Build instrumentation.ts. Verify jobs register without errors on dev startup.

23. Build all Phase 1 dashboard pages: /goals, /focus, /ai, /settings/ai.

24. Modify /dashboard page to add Goals widget, Active Block banner, Suggestion card.

25. Build all Phase 1 components (GoalCard, GoalForm, GoalProgressBar, FocusBlockCard, FocusBlockModal, ActiveBlockBanner, SuggestionCard, InsightCard, AIPerformanceSummary).

26. Update Sidebar.tsx to add new nav items.

27. Extend extension-sync-service.ts with pollSuggestions() and settings poll extensions (Sections 8B, 8E). Do NOT add page_visits support yet — that is Phase 3.

28. Update README.md.

29. Run bun typecheck. Fix all type errors before proceeding to Phase 2 tables.

|                                                                                                                                                                                                                                                                 |
|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| **PHASE 2 & 3 NOTE** Build Phase 2 and Phase 3 routes and components only when Phase 1 is fully functional and all feature flags for Phase 1 tables are tested. Phase 2 and 3 tables are already migrated; only their routes, UI, and extension changes remain. |

**CRITICAL REMINDERS — READ BEFORE WRITING CODE**

|                                                                                                                                            |
|--------------------------------------------------------------------------------------------------------------------------------------------|
| **✦** This document EXTENDS the original build prompt. All original rules (1–12) still apply.                                              |
| **✦** 32 tables total — 20 original + 12 new. Verify count after migration.                                                                |
| **✦** Zero process.env calls outside lib/config.ts — identical rule applies to all new variables.                                          |
| **✦** AI evaluation failure must NEVER cause sync failure — Rule 14.                                                                       |
| **✦** Calendar tokens use AES-256-GCM via lib/crypto.ts — never stored or logged in plain text.                                            |
| **✦** Page classifier runs on-device — raw URLs never reach the server — Rule 18.                                                          |
| **✦** wellbeing_checkins is deleted FIRST on account deletion — Rule 17.                                                                   |
| **✦** Goal progress is append-only — DELETE + INSERT, never UPDATE — Rule 19.                                                              |
| **✦** Suggestion cooldown is per rule_id, not global — Rule 20.                                                                            |
| **✦** Weekly insights are read from ai_insights table, never computed on the fly — Rule 21.                                                |
| **✦** Phase 1 feature flags default to true (FEATURE_GOALS, FEATURE_FOCUS_BLOCKS, FEATURE_AI_SUGGESTIONS). Phase 2 and 3 default to false. |
| **✦** All new timestamps in UTC. Convert to user.timezone in client components using Intl.DateTimeFormat.                                  |
| **✦** config.app.name is never hardcoded — applies to all new UI components.                                                               |
| **✦** Every new route validates its body with Zod. Returns 422 + issues\[\] on failure. No unvalidated data reaches the DB.                |

**Begin.**

*Build for the user. They are a person, not a data source.*
