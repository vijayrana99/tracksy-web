# Timezone Handling

This document describes how Tracksy handles timezones across the system.

---

## Overview

Tracksy uses a **"UTC Storage, Local Display"** architecture:

1. **Storage**: All timestamps are stored in UTC
2. **Display**: Timestamps are converted to the user's local timezone for display
3. **Queries**: Date range queries are calculated relative to the user's timezone

---

## Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│  Chrome         │     │  Backend API    │     │  PostgreSQL     │
│  Extension      │────▶│  (UTC Storage)  │────▶│  (UTC)          │
└─────────────────┘     └─────────────────┘     └─────────────────┘
                                │
                                ▼
                         ┌─────────────────┐
                         │  Query with    │
                         │  User's TZ     │
                         └─────────────────┘
                                │
                                ▼
                         ┌─────────────────┐     ┌─────────────────┐
                         │  Frontend       │◀────│  User's         │
                         │  (Local Display)│     │  Timezone      │
                         └─────────────────┘     └─────────────────┘
```

---

## User Timezone Storage

User timezone is stored in `user_preferences.timezone` table:

```sql
-- Stored as IANA timezone string
-- Examples: 'Asia/Kathmandu', 'America/New_York', 'Europe/London'
```

The timezone can be:
- Set by user in Settings → Preferences
- Defaults to `'UTC'` if not set

---

## API Implementation

### Timezone-Aware Queries

Stats APIs use `AT TIME ZONE` SQL to convert UTC to user's timezone:

```typescript
// Example from /api/stats/summary
const userTz = prefs?.timezone || 'UTC';

const dailyTotals = await db
  .select({
    date: sql`DATE(${dailyActivity.date} AT TIME ZONE 'UTC' AT TIME ZONE ${userTz})`.as('date'),
    // ...
  })
```

### APIs with Timezone Support

| API | Timezone Handling |
|-----|------------------|
| `/api/stats/summary` | ✅ Daily totals grouped by user's TZ |
| `/api/stats/sites` | ✅ firstSeen/lastSeen in user's TZ |
| `/api/stats/hourly` | ✅ Hour aggregation in user's TZ |
| `/api/stats/focus` | ✅ Focus blocks in user's TZ |
| `/api/stats/weekly-rhythm` | ✅ Day of week in user's TZ |
| `/api/stats/compare` | ✅ Comparison based on user's TZ |
| `/api/stats/domain/[domain]` | ✅ Daily breakdown in user's TZ |

---

## Frontend Implementation

### Date Range Calculations

The frontend calculates date ranges in local time:

```typescript
// lib/utils/date-range.ts
const now = new Date()
const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())

// For 7d: today - 7 days
const from = new Date(today)
from.setDate(from.getDate() - 7)

// Result: 'YYYY-MM-DD' strings in local time
```

### Display Conversion

Frontend converts UTC timestamps to local time for display:

```typescript
// In FocusTab.tsx
function toLocalTime(isoString: string) {
  const date = new Date(isoString)
  const h = date.getHours().toString().padStart(2, '0')
  const m = date.getMinutes().toString().padStart(2, '0')
  return `${h}:${m}`
}
```

---

## Session Duration

Session duration is configurable via environment variables:

| Variable | Default | Description |
|----------|---------|-------------|
| `JWT_ACCESS_EXPIRES` | `720m` (12h) | Access token lifetime |
| `JWT_REFRESH_EXPIRES` | `90d` | Refresh token lifetime |

**Duration format**: `15m`, `1h`, `24h`, `7d`, `90d`

---

## Common Issues

### 1. Dates Showing Wrong Day

**Symptom**: Activity showing as previous/next day

**Cause**: Timezone not set in user preferences

**Fix**: Set timezone in Settings → Preferences

### 2. Hourly Activity Wrong

**Symptom**: Hours don't match local time

**Cause**: Timezone not set, or data stored with wrong timezone

**Fix**: Ensure user timezone is set in preferences

### 3. Date Range Query Empty

**Symptom**: Query returns no data for selected date

**Cause**: Frontend sending wrong date due to UTC conversion

**Fix**: Use `toLocaleDateString('en-CA')` for local date format

---

## Best Practices

1. **Always set user timezone** on first login
2. **Store all dates in UTC** in database
3. **Convert to local time** only at display layer
4. **Use timezone-aware queries** for aggregations
5. **Test with different timezones** to ensure consistency

---

## Related Files

| File | Purpose |
|------|---------|
| `lib/config.ts` | Configuration including session duration |
| `lib/utils/date-range.ts` | Date range calculations |
| `app/api/stats/*/route.ts` | Timezone-aware stats APIs |
| `components/analytics/FocusTab.tsx` | Local time display |
