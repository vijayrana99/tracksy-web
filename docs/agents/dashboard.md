# AI Agent Documentation: Dashboard Page

This document provides comprehensive information for AI agents working with the Dashboard page.

---

## Overview

The Dashboard page (`app/(dashboard)/dashboard/page.tsx`) is the main landing page showing today's productivity summary. It displays real-time stats, hourly activity charts, category breakdowns, goals progress, AI insights, and focus blocks.

**URL**: `/dashboard`

---

## File Structure

```
app/(dashboard)/dashboard/
└── page.tsx              # Main Dashboard page (914 lines, client component)
```

---

## API Endpoints

### 1. `/api/stats/summary` - Today's Summary

**Query Parameters**:
- `from` (string): Start date (today)
- `to` (string): End date (today)

**Response**:
```typescript
{
  totalSeconds: number;
  totalVisits: number;
  uniqueSites: number;
  dailyTotals: Array<{
    date: string;
    totalSeconds: number;
    totalVisits: number;
  }>;
  topSites: Array<{
    domain: string;
    totalSeconds: number;
    totalVisits: number;
  }>;
}
```

---

### 2. `/api/stats/compare` - Yesterday Comparison

**Query Parameters**:
- `from` (string): Today's date
- `to` (string): Today's date
- `prevFrom` (string): Yesterday's date
- `prevTo` (string): Yesterday's date

**Response**:
```typescript
{
  current: { totalSeconds: number; totalVisits: number };
  previous: { totalSeconds: number; totalVisits: number };
  delta: {
    totalSeconds: number;
    totalSecondsPercent: number;
    totalVisits: number;
    totalVisitsPercent: number;
  };
}
```

---

### 3. `/api/settings` - User Settings

**Response**:
```typescript
{
  pomodoro: {
    isEnabled: boolean;
    workDuration: number;
    breakDuration: number;
  };
  activeFocusBlock: {
    id: string;
    label: string;
    intentText: string;
    scheduledEnd: string; // ISO date
  } | null;
}
```

---

### 4. `/api/goals` - Active Goals

**Response**:
```typescript
{
  goals: Array<{
    id: string;
    goalType: 'daily_limit' | 'weekly_limit' | 'daily_minimum' | 'weekly_minimum';
    scope: 'domain' | 'category' | 'total';
    domain?: string;
    category?: string;
    label?: string;
    currentSeconds: number;
    targetSeconds: number;
  }>;
}
```

---

### 5. `/api/ai/suggestions` - AI Suggestions

**Query Parameters**:
- `status` (string): Filter by status (e.g., "pending")
- `limit` (number): Max results

**Response**:
```typescript
{
  suggestions: Array<{
    id: string;
    type: string;
    title: string;
    description: string;
    status: 'pending' | 'accepted' | 'dismissed';
  }>;
}
```

---

## Data Flow

1. **Date Calculation**: `getTodayRange()` computes today and yesterday dates
2. **Parallel Fetching**: `Promise.all` fetches 5 endpoints simultaneously:
   - `/api/stats/summary` - Today's stats
   - `/api/stats/compare` - Yesterday comparison
   - `/api/settings` - Pomodoro & focus block status
   - `/api/goals` - Active goals
   - `/api/ai/suggestions` - Pending AI suggestions
3. **State Management**: Local state for summary, compare, goals, suggestions, pomodoro, focus block
4. **Data Transformation**:
   - `hourlyData`: Maps daily totals to hourly format
   - `categoryData`: Aggregates topSites by category using `getCategoryForDomain()`
   - `goalRate`: Calculates percentage of goals completed
5. **Rendering**: Displays 5 rows of components

---

## Components

### StatCard
```typescript
interface StatCardProps {
  label: string;           // Card title (e.g., "Total Screen Time")
  value: string;          // Main metric value
  subValue?: string;      // Subtitle (e.g., "15% vs yesterday")
  trend?: 'up' | 'down' | 'neutral';
  accent?: string;        // CSS gradient for accent bar
}
```

**Dashboard StatCards**:
1. **Total Screen Time** - Today's total tracked time
2. **Sites Visited** - Unique domains visited today
3. **Pomodoro Sessions** - X/Y sessions completed
4. **Goal Rate** - Percentage of goals achieved

---

### TopSitesList
```typescript
interface TopSitesListProps {
  sites: Array<{
    domain: string;
    totalSeconds: number;
    totalVisits: number;
  }>;
}
```

Displays top 5 sites with favicon, progress bar, and formatted duration.

---

### HourlyChart
Displays hourly activity distribution using Recharts BarChart.

---

### CategoryDonut
Displays category breakdown using Recharts PieChart with category colors.

---

### ProductivityTrendChart
Shows 7-day productivity trend using Recharts.

---

### WeeklyFocusChart
Shows weekly focus hours using Recharts AreaChart.

---

### GoalsProgress
Displays active goals with progress bars:
- **Limit goals**: Red when over 90%, indigo otherwise
- **Minimum goals**: Green when met (100%), indigo otherwise

---

### AI Insight Card
Displays AI-generated insight about browsing patterns.

---

### Focus Block Card
Shows active or scheduled focus block with countdown timer.

---

## Date Helpers

### `getTodayRange()`
Located: `app/(dashboard)/dashboard/page.tsx:461-472`

```typescript
function getTodayRange() {
  const today = new Date(); // Start of today
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  
  return {
    todayFrom: today.toISOString().split('T')[0],
    todayTo: today.toISOString().split('T')[0],
    yesterdayFrom: yesterday.toISOString().split('T')[0],
    yesterdayTo: yesterday.toISOString().split('T')[0],
  };
}
```

---

## Category Colors

```typescript
const CATEGORY_COLORS: Record<string, string> = {
  Work: '#6366f1',
  Entertainment: '#8b5cf6',
  Social: '#a78bfa',
  Education: '#34d399',
  News: '#f59e0b',
  Shopping: '#ec4899',
  Health: '#10b981',
  Other: '#374151',
}
```

---

## Database Schema

### `dailyActivity` Table
```sql
daily_activity (
  id: uuid PRIMARY KEY,
  user_id: uuid REFERENCES users(id),
  domain: text NOT NULL,
  date: timestamp NOT NULL,
  time_seconds: integer DEFAULT 0,
  visit_count: integer DEFAULT 0,
  created_at: timestamp,
  updated_at: timestamp
)
-- Unique index: (user_id, domain, date)
```

### `userGoals` Table
```sql
user_goals (
  id: uuid PRIMARY KEY,
  user_id: uuid REFERENCES users(id),
  goal_type: text NOT NULL,      -- daily_limit, weekly_limit, daily_minimum, weekly_minimum
  scope: text NOT NULL,          -- domain, category, total
  domain: text,
  category: text,
  target_seconds: integer,
  target_days: integer,
  label: text,
  starts_on: timestamp,
  ...
)
```

---

## Utility Functions

### `formatDuration(seconds: number): string`
Located: `lib/utils/time.ts`

Converts seconds to human-readable format:
- `< 60s` → `Xs`
- `< 3600s` → `Xm Ys`
- `>= 3600s` → `Xh Ym`

### `getCategoryForDomain(domain: string): string`
Located: `lib/utils/categories.ts`

Returns category for a domain:
- **Work**: github.com, notion.so, slack.com, figma.com, etc.
- **Entertainment**: youtube.com, netflix.com, twitch.tv, reddit.com
- **Social**: twitter.com, facebook.com, instagram.com, discord.com
- **Education**: udemy.com, coursera.org, stackoverflow.com
- **News**: nytimes.com, bbc.com, cnn.com
- **Other**: Default fallback

---

## Common Patterns

### Adding a New StatCard
1. Fetch required data from existing or new API endpoint
2. Add state variable for the data
3. Add fetch call in `useEffect`
4. Render new `<StatCard />` in Row 1

### Modifying Goals Display
- Goals are fetched from `/api/goals`
- Progress percentage: `(currentSeconds / targetSeconds) * 100`
- Bar color logic: Limit goals use red when over 90%

### Focus Block Integration
- Active focus block comes from `/api/settings`
- Countdown: `Math.floor((scheduledEnd - Date.now()) / 60000)` minutes remaining

---

## Related Pages

| Page | URL | Description |
|------|-----|-------------|
| Analytics | `/analytics` | Detailed analytics with date range selector |
| Goals | `/goals` | Goal management |
| AI | `/ai` | AI insights and suggestions |
| Settings | `/settings` | User preferences |

---

## Testing Considerations

- Mock API responses for unit tests
- Test empty states (no activity, no goals, no suggestions)
- Verify date calculations across month/year boundaries
- Test focus block countdown display

---

## Related Files

| File | Purpose |
|------|---------|
| `app/api/stats/summary/route.ts` | Summary API endpoint |
| `app/api/stats/compare/route.ts` | Comparison API endpoint |
| `app/api/settings/route.ts` | Settings API endpoint |
| `app/api/goals/route.ts` | Goals API endpoint |
| `app/api/ai/suggestions/route.ts` | AI suggestions endpoint |
| `lib/utils/time.ts` | Time formatting utilities |
| `lib/utils/categories.ts` | Domain categorization |
| `lib/db/schema.ts` | Database schema definitions |
