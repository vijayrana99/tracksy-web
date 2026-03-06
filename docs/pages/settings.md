# AI Agent Documentation: Settings Pages

This document provides comprehensive information for AI agents working with the Settings pages.

---

## Overview

The Settings section provides multiple pages for configuring different aspects of the Tracksy application.

**URL Pattern**: `/settings/[section]`

**Available Pages**:
| Section | URL | Description |
|---------|-----|-------------|
| Preferences | `/settings/preferences` | General app preferences |
| Blocked | `/settings/blocked` | Site blocking configuration |
| Pomodoro | `/settings/pomodoro` | Pomodoro timer settings |
| Notifications | `/settings/notifications` | Notification preferences |
| Limits | `/settings/limits` | Usage limits |
| AI | `/settings/ai` | AI features configuration |
| Account | `/account` | Profile & security |

---

## File Structure

```
app/(dashboard)/settings/
├── preferences/
│   └── page.tsx          # General preferences
├── blocked/
│   └── page.tsx          # Blocked sites
├── pomodoro/
│   └── page.tsx          # Pomodoro settings
├── notifications/
│   └── page.tsx          # Notification settings
├── limits/
│   └── page.tsx          # Usage limits
└── ai/
    └── page.tsx          # AI settings

app/api/settings/
├── preferences/route.ts  # GET/PATCH preferences
├── blocked/route.ts      # GET/PATCH blocked sites
├── pomodoro/route.ts     # GET/PATCH pomodoro settings
├── notifications/route.ts # GET/PATCH notification settings
├── limits/route.ts       # GET/PATCH limits
└── ai/route.ts           # GET/PATCH AI settings
```

---

## API Endpoints

### 1. `/api/settings/preferences` - General Preferences

**GET** - Retrieve user preferences

**Response**:
```typescript
{
  preferences: {
    nightMode: boolean;
    viewTimeInBadge: boolean;
    inactivityIntervalS: number;
    timezone: string;
    pageLevelTrackingEnabled: boolean;
  };
}
```

**PATCH** - Update preferences

**Request Body**:
```typescript
{
  nightMode?: boolean;
  viewTimeInBadge?: boolean;
  inactivityIntervalS?: number;
  timezone?: string;
  pageLevelTrackingEnabled?: boolean;
}
```

---

### 2. `/api/settings/blocked` - Blocked Sites

**GET** - List blocked sites and categories

**Response**:
```typescript
{
  blocked: {
    domains: string[];
    categories: string[];
  };
}
```

**PATCH** - Update blocked list

**Request Body**:
```typescript
{
  domains?: string[];
  categories?: string[];
}
```

---

### 3. `/api/settings/pomodoro` - Pomodoro Settings

**GET** - Get pomodoro configuration

**Response**:
```typescript
{
  pomodoro: {
    isEnabled: boolean;
    workDuration: number;      // minutes
    breakDuration: number;     // minutes
    longBreakDuration: number; // minutes
    sessionsBeforeLongBreak: number;
  };
}
```

**PATCH** - Update pomodoro settings

**Request Body**:
```typescript
{
  isEnabled?: boolean;
  workDuration?: number;
  breakDuration?: number;
  longBreakDuration?: number;
  sessionsBeforeLongBreak?: number;
}
```

---

### 4. `/api/settings/notifications` - Notification Settings

**GET** - Get notification preferences

**Response**:
```typescript
{
  notifications: {
    dailyNotificationEnabled: boolean;
    dailyNotificationTimeMs: number;
    quietHoursStart?: string;  // "HH:mm"
    quietHoursEnd?: string;    // "HH:mm"
    preferredChannel: 'browser' | 'email';
  };
}
```

**PATCH** - Update notifications

**Request Body**:
```typescript
{
  dailyNotificationEnabled?: boolean;
  dailyNotificationTimeMs?: number;
  quietHoursStart?: string;
  quietHoursEnd?: string;
  preferredChannel?: 'browser' | 'email';
}
```

---

### 5. `/api/settings/limits` - Usage Limits

**GET** - Get usage limits

**Response**:
```typescript
{
  limits: {
    maxDailyTime?: number;      // seconds
    maxSitesTracked?: number;
    allowBlockDeferral: boolean;
  };
}
```

**PATCH** - Update limits

**Request Body**:
```typescript
{
  maxDailyTime?: number;
  maxSitesTracked?: number;
  allowBlockDeferral?: boolean;
}
```

---

### 6. `/api/settings/ai` - AI Settings

**GET** - Get AI feature preferences

**Response**:
```typescript
{
  ai: {
    aiSuggestionsEnabled: boolean;
    suggestionAggressiveness: number;  // 1-5
    maxNudgesPerDay: number;
    wellbeingEnabled: boolean;
    shareAnonymisedData: boolean;
  };
}
```

**PATCH** - Update AI settings

**Request Body**:
```typescript
{
  aiSuggestionsEnabled?: boolean;
  suggestionAggressiveness?: number;
  maxNudgesPerDay?: number;
  wellbeingEnabled?: boolean;
  shareAnonymisedData?: boolean;
}
```

---

## Database Schema

### `userPreferences` Table

```sql
user_preferences (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  night_mode: boolean DEFAULT false,
  view_time_in_badge: boolean DEFAULT true,
  inactivity_interval_s: integer DEFAULT 300,
  daily_notification_enabled: boolean DEFAULT false,
  daily_notification_time_ms: integer DEFAULT 64800000,
  allow_block_deferral: boolean DEFAULT true,
  show_changelog: boolean DEFAULT true,
  install_date: timestamp,
  timezone: text,
  ai_suggestions_enabled: boolean DEFAULT true,
  suggestion_aggressiveness: integer DEFAULT 3,
  max_nudges_per_day: integer DEFAULT 5,
  quiet_hours_start: text,
  quiet_hours_end: text,
  preferred_channel: text DEFAULT 'browser',
  wellbeing_enabled: boolean DEFAULT false,
  share_anonymised_data: boolean DEFAULT false,
  goals_dashboard_visible: boolean DEFAULT true,
  page_level_tracking_enabled: boolean DEFAULT false,
  updated_at: timestamp DEFAULT NOW()
)
```

---

## Common Patterns

### Loading Settings

1. Page mounts
2. Fetch from `/api/settings/[section]`
3. Populate form fields
4. User modifies settings
5. Save button triggers PATCH

### Form Validation

- Client-side validation before API calls
- Error messages displayed inline

---

## Related Pages

| Page | URL |
|------|-----|
| Dashboard | `/dashboard` |
| Account | `/account` |

---

## Related Files

| File | Purpose |
|------|---------|
| `app/(dashboard)/settings/*/page.tsx` | Settings pages |
| `app/api/settings/*/route.ts` | Settings APIs |
| `lib/db/schema.ts` | Database schema |
