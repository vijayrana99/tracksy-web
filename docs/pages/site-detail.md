# AI Agent Documentation: Site Detail Page

This document provides comprehensive information for AI agents working with the Site Detail page.

---

## Overview

The Site Detail page (`app/(dashboard)/sites/[domain]/page.tsx`) shows detailed analytics for a specific tracked domain, including time trends, hourly distribution, and category information.

**URL**: `/sites/[domain]`

---

## File Structure

```
app/(dashboard)/sites/
├── page.tsx              # Sites list page
└── [domain]/
    └── page.tsx          # Site detail page (356 lines, client component)

app/api/stats/
├── domain/[domain]/route.ts  # GET single domain details
```

---

## API Endpoints

### `/api/stats/domain/[domain]` - Single Domain Details

**GET** - Get detailed stats for a specific domain

**Query Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `from` | string | Yes | Start date (YYYY-MM-DD) |
| `to` | string | Yes | End date (YYYY-MM-DD) |

**Response**:
```typescript
{
  domain: string;
  faviconUrl: string | null;
  totalSeconds: number;
  totalVisits: number;
  dailyTotals: Array<{
    date: string;
    totalSeconds: number;
    totalVisits: number;
  }>;
  hourlyDistribution: Array<{
    hour: number;
    totalSeconds: number;
  }>;
  category: string;
  firstSeen: string;
  lastSeen: string;
}
```

---

## Data Flow

1. **Param Resolution**: Get domain from route params, dates from URL searchParams
2. **State Management**:
   - `domain`: The domain being viewed
   - `data`: Detailed stats from API
   - `loading`: Loading state
3. **Data Fetching**: Single fetch to `/api/stats/domain/[domain]?from=X&to=Y`
4. **Date Range**: Default 7 days, can be changed

---

## Features

### Header Section

- **Domain name**: Displayed prominently
- **Favicon**: Site icon
- **Category badge**: Category (Work, Entertainment, etc.)
- **Date range selector**: Filter data by date

### Stats Grid

Shows key metrics:
- **Total Time**: Total time spent on site
- **Total Visits**: Number of visits
- **Average per Day**: Daily average
- **Most Active Day**: Peak usage day

### Daily Trend Chart

Line/bar chart showing time spent each day in the selected range.

### Hourly Distribution

Bar chart showing activity by hour of day (0-23).

### Recent Activity

List of recent browsing sessions on this domain.

---

## Components

### KpiCard

Displays a single metric.

```typescript
interface KpiCardProps {
  label: string;
  value: string;
  subValue?: string;
}
```

---

## Database Schema

### Queries `dailyActivity` Table

```sql
SELECT 
  domain,
  date,
  SUM(time_seconds) as totalSeconds,
  SUM(visit_count) as totalVisits
FROM daily_activity
WHERE user_id = ? AND domain = ? AND date BETWEEN ? AND ?
GROUP BY domain, date
ORDER BY date
```

### Queries `hourlyActivity` Table

```sql
SELECT 
  hour,
  SUM(time_seconds) as totalSeconds
FROM hourly_activity
WHERE user_id = ? AND domain = ? AND date BETWEEN ? AND ?
GROUP BY hour
ORDER BY hour
```

---

## Category Detection

Domain categories are determined by `lib/utils/categories.ts`:

```typescript
function getCategoryForDomain(domain: string): string {
  // Returns: 'Work' | 'Entertainment' | 'Social' | 
  //          'Education' | 'News' | 'Shopping' | 'Health' | 'Other'
}
```

---

## Common Patterns

### Date Range Changes

1. User selects new date range
2. URL updates with new `from`/`to` params
3. Data re-fetches with new date range

### Back Navigation

1. User clicks back or breadcrumb
2. Returns to `/sites` with previous filters

---

## Related Pages

| Page | URL | Description |
|------|-----|-------------|
| Sites List | `/sites` | Paginated list of all sites |
| Dashboard | `/dashboard` | Top sites summary |

---

## Related Files

| File | Purpose |
|------|---------|
| `app/(dashboard)/sites/[domain]/page.tsx` | Site detail page |
| `app/api/stats/domain/[domain]/route.ts` | Domain API |
| `lib/utils/categories.ts` | Category detection |
| `lib/utils/time.ts` | Time formatting |
