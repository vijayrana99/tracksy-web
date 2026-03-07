# Tracksy Backend - Phase 2 Implementation

**Date:** March 7, 2026  
**Scope:** Backend implementation completing missing pieces from original spec

---

## Summary

This document details the Phase 2 backend implementation that adds missing endpoints, migrations, and schema updates to support the Chrome extension sync flow and analytics features.

---

## Database Migrations

### 001: Add Columns to Site Categories
**File:** `migrations/001_add_site_categories_columns.sql`

Adds tracking for user category overrides:
- `is_custom` (BOOLEAN) - distinguishes user overrides from auto-assigned
- `source` (TEXT) - tracks origin: 'auto', 'user', or 'ai_suggestion'

### 002: Add Status to Focus Blocks
**File:** `migrations/002_add_focus_blocks_status.sql`

Adds state machine support for focus blocks:
- `status` (TEXT) - 'scheduled', 'active', 'paused', 'completed', 'cancelled'
- Backfills all existing rows with 'scheduled'
- Adds index on (user_id, status) for efficient queries

### 003: Create Day Annotations Table
**File:** `migrations/003_create_day_annotations.sql`

New table for user notes on specific dates:
- Primary key: (user_id, date)
- Stores note_text up to 200 characters
- Includes created_at and updated_at timestamps

---

## Schema Updates

### lib/db/schema.ts

**siteCategories table** - Added:
- `isCustom: boolean` - User-created override flag
- `source: text` - Origin of category assignment

**focusBlocks table** - Added:
- `status: text` - State machine state
- `updatedAt: timestamp` - Track modifications

**New dayAnnotations table** - Created with:
- `userId`, `date`, `noteText`
- Primary key on (userId, date)
- Index on (userId, date DESC)

---

## New Shared Module

### lib/sync/transform.ts

Extracted settings input transformation to avoid duplication between sync routes:

```typescript
// Raw input (from extension/web app)
{ blocked: [{ domain: 'example.com' }] }

// Transformed (for syncSettings)
{ blockedDomains: ['example.com'] }
```

Used by both `POST /api/sync` and `PATCH /api/settings`.

---

## API Endpoints

### Settings

**PATCH /api/settings** - Added  
Allows web app to push settings changes without waiting for extension sync.

### Categories

**PUT /api/categories/[domain]** - Updated  
Now uses `cleanDomain()` and sets `isCustom: true`, `source: 'user'`

**DELETE /api/categories/[domain]** - Updated  
Only removes custom overrides (is_custom = true)

### Stats - Sites

**GET /api/stats/sites/[domain]** - New  
Deep-dive analytics for a single domain:
- Total seconds, visit count, avg session
- Longest session with timestamp
- Daily breakdown
- Hourly profile
- Recent sessions list

### Stats - Focus

**GET /api/stats/focus/deep-work** - New  
Identifies continuous work sessions:
- Configurable min block duration (default 25 min)
- Configurable max gap between intervals (default 3 min)
- Groups by Work/Education categories
- Returns blocks by day

**GET /api/stats/focus/context-switches** - New  
Counts domain transitions:
- Total switches in period
- Average switches per hour
- Switches grouped by day
- Switches grouped by hour of day

### Stats - Patterns

**GET /api/stats/weekly-rhythm** - New  
Analyzes time patterns by day of week:
- Average total seconds per day
- Average productive (Work/Education) seconds per day
- Sample count per day

### Annotations

**GET /api/annotations** - New  
Fetches notes for date range

**POST /api/annotations** - New  
Creates or updates note for a date

**DELETE /api/annotations/[date]** - New  
Removes note for a specific date

### Focus Blocks

**PATCH /api/focus/blocks/[id]** - Updated  
Added state machine validation:
- Valid transitions: scheduled→active, scheduled→cancelled, active→paused, active→completed, active→cancelled, paused→active, paused→cancelled
- Sets actual_start when transitioning scheduled→active
- Sets actual_end when completing or cancelling

**DELETE /api/focus/blocks/[id]** - Updated  
Changed from hard delete to soft cancel:
- Sets status = 'cancelled'
- Preserves history
- Won't cancel already-terminal blocks

---

## Validation Updates

### lib/validators/index.ts

Added `status` field to `BaseFocusBlockSchema` to allow status transitions via PATCH.

---

## Usage

### Run Migrations
```bash
# Apply all Phase 2 migrations
psql $DATABASE_URL -f migrations/001_add_site_categories_columns.sql
psql $DATABASE_URL -f migrations/002_add_focus_blocks_status.sql
psql $DATABASE_URL -f migrations/003_create_day_annotations.sql

# Or use drizzle-kit
bunx drizzle-kit migrate
```

### Extension Sync Flow
1. Extension calls `POST /api/sync/migrate` on first install
2. Extension calls `POST /api/sync` periodically
3. Extension polls `GET /api/settings` for config

### Web App Features
- Goals CRUD via `/api/goals`
- Settings read/write via `/api/settings`
- Site analytics via `/api/stats/sites`, `/api/stats/sites/[domain]`
- Focus analytics via `/api/stats/focus/*`
- Weekly patterns via `/api/stats/weekly-rhythm`
- Day annotations via `/api/annotations`

---

## Breaking Changes

None. All changes are backward-compatible additions.

---

## Related Documentation

- `docs/chrome-extension-api-reference.md` - Extension sync contract
- `docs/tracksy-backend-phase2-corrections.md` - Implementation corrections
