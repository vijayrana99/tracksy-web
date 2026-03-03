# AI Agent Documentation: Dashboard Analytics

This document provides comprehensive information for AI agents working with the Dashboard Analytics page.

---

## Overview

The Analytics page (`app/(dashboard)/analytics/page.tsx`) displays user productivity statistics including time tracking data, activity heatmaps, category breakdowns, and period comparisons. It fetches data from multiple API endpoints and renders it using modular components.

---

## File Structure

```
app/(dashboard)/analytics/
└── page.tsx              # Main Analytics page (client component)

components/analytics/
├── AnalyticsHeader.tsx   # Header with date range selector & export
├── TabNav.tsx            # Tab navigation (overview, sites, categories, goals)
├── KpiCard.tsx           # Key metric display cards
├── ActivityDistributionChart.tsx  # Bar/line chart for daily activity
├── CategoryBreakdown.tsx # Pie/donut chart showing category distribution
└── ActivityIntensityHeatmap.tsx    # Hourly activity heatmap grid
```

---

## API Endpoints

### 1. `/api/stats/summary` - Summary Statistics

**Purpose**: Get aggregate statistics for a date range.

**Query Parameters**:
- `from` (string, required): Start date in ISO format (YYYY-MM-DD)
- `to` (string, required): End date in ISO format (YYYY-MM-DD)

**Response**:
```typescript
{
  totalSeconds: number;       // Total tracked time in seconds
  totalVisits: number;       // Total number of visits
  uniqueSites: number;       // Count of unique domains
  dailyTotals: Array<{
    date: string;            // YYYY-MM-DD format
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

### 2. `/api/stats/heatmap` - Hourly Activity

**Purpose**: Get hourly breakdown of activity for heatmap visualization.

**Query Parameters**:
- `from` (string, required): Start date
- `to` (string, required): End date

**Response**:
```typescript
{
  rows: Array<{
    date: string;            // YYYY-MM-DD
    hour: number;           // 0-23
    totalSeconds: number;
    sessionCount: number;
  }>;
}
```

---

### 3. `/api/stats/compare` - Period Comparison

**Purpose**: Compare current period stats with previous period.

**Query Parameters**:
- `from` (string, required): Current period start
- `to` (string, required): Current period end
- `prevFrom` (string, required): Previous period start
- `prevTo` (string, required): Previous period end

**Response**:
```typescript
{
  current: {
    totalSeconds: number;
    totalVisits: number;
  };
  previous: {
    totalSeconds: number;
    totalVisits: number;
  };
  delta: {
    totalSeconds: number;           // Absolute difference
    totalSecondsPercent: number;    // Percentage change
    totalVisits: number;
    totalVisitsPercent: number;
  };
}
```

---

## Date Range Options

The page supports three date range options (passed via URL searchParams):

| Range | Description | Previous Period |
|-------|-------------|-----------------|
| `7d`  | Last 7 days | 7 days before |
| `30d` | Last 30 days | 30 days before |
| `90d` | Last 90 days | 90 days before |

The `getDateRange()` function in `app/(dashboard)/analytics/page.tsx:24-73` calculates these ranges dynamically.

---

## Data Flow

1. **URL Param Resolution**: Uses React `use()` to resolve `searchParams` promise
2. **State Management**: Local state for `range`, `activeTab`, `isComparing`
3. **Data Fetching**: `useEffect` triggers on `range` change, fetches from 3 APIs in parallel
4. **Data Transformation**: 
   - `categoryData`: Aggregates `topSites` by category using `getCategoryForDomain()`
   - `chartData`: Maps `dailyTotals` for chart consumption
5. **Rendering**: Passes transformed data to child components

---

## Component Interfaces

### KpiCard
```typescript
interface KpiCardProps {
  label: string;           // Card title
  value: string;          // Main metric value (formatted string)
  subValue?: string;      // Subtitle description
  trend?: {               // Optional trend indicator
    value: number;        // Percentage change
    positive: boolean;    // Is change positive?
  };
  percentage?: string;     // Optional percentage display
}
```

### ActivityDistributionChart
```typescript
interface ChartDataPoint {
  date: string;            // YYYY-MM-DD
  totalSeconds: number;
  productiveSeconds: number;
}

// Props
interface ActivityDistributionChartProps {
  data: ChartDataPoint[];
}
```

### CategoryBreakdown
```typescript
interface CategoryData {
  name: string;           // Category name (Work, Entertainment, etc.)
  totalSeconds: number;
  color: string;          // Hex color code
  percentage: number;     // Percentage of total time
}

// Props
interface CategoryBreakdownProps {
  categories: CategoryData[];
  totalSites: number;     // Total unique sites count
}
```

### ActivityIntensityHeatmap
```typescript
interface HeatmapRow {
  date: string;           // YYYY-MM-DD
  hour: number;           // 0-23
  totalSeconds: number;
  sessionCount: number;
}

// Props
interface ActivityIntensityHeatmapProps {
  data: HeatmapRow[];
}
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

### `hourlyActivity` Table
```sql
hourly_activity (
  user_id: uuid REFERENCES users(id),
  domain: text NOT NULL,
  date: timestamp NOT NULL,
  hour: integer NOT NULL (0-23),
  time_seconds: integer DEFAULT 0,
  session_count: integer DEFAULT 0,
  created_at: timestamp,
  updated_at: timestamp
)
-- Primary key: (user_id, domain, date, hour)
```

---

## Authentication

All stats API endpoints require authentication via the `requireAuth()` middleware. The middleware:
1. Extracts token from `Authorization: Bearer <token>` header
2. Validates JWT and retrieves user
3. Returns `authUser` object with `userId` for queries

---

## Category Colors

```typescript
const CATEGORY_COLORS: Record<string, string> = {
  Work: '#6366f1',        // Indigo
  Entertainment: '#8b5cf6', // Purple
  Social: '#a78bfa',       // Light purple
  Education: '#34d399',    // Emerald
  News: '#f59e0b',        // Amber
  Shopping: '#ec4899',    // Pink
  Health: '#10b981',      // Green
  Other: '#6b7280',       // Gray
}
```

---

## Common Patterns

### Adding a New KPI Card
1. Fetch required data from existing API or add new endpoint
2. Add state for new data in `AnalyticsPage`
3. Pass formatted value to `KpiCard` component

### Adding a New Chart
1. Create component in `components/analytics/`
2. Define props interface matching component
3. Transform API data in the page's `useMemo` hooks
4. Render in appropriate section

### Modifying Date Range Logic
- Update `getDateRange()` function in `page.tsx`
- Ensure API calls use correct `from`, `to`, `prevFrom`, `prevTo`

---

## Testing Considerations

- Mock API responses for unit tests
- Test with empty data states (no activity)
- Verify date range calculations for edge cases (month boundaries, leap years)
- Test category assignment for subdomain patterns

---

## Related Files

| File | Purpose |
|------|---------|
| `app/api/stats/summary/route.ts` | Summary API endpoint |
| `app/api/stats/heatmap/route.ts` | Heatmap API endpoint |
| `app/api/stats/compare/route.ts` | Comparison API endpoint |
| `lib/utils/time.ts` | Time formatting utilities |
| `lib/utils/categories.ts` | Domain categorization |
| `lib/db/schema.ts` | Database schema definitions |
| `lib/auth/middleware.ts` | Authentication middleware |
