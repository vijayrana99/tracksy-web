# AI Agent Documentation: Analytics Page

This document provides comprehensive information for AI agents working with the Analytics page.

---

## Overview

The Analytics page (`app/(dashboard)/analytics/page.tsx`) provides detailed productivity analytics with date range selection, category breakdowns, activity heatmaps, and period comparisons. It's a more detailed view than the Dashboard, allowing users to analyze their browsing patterns over extended periods.

**URL**: `/analytics`

---

## File Structure

```
app/(dashboard)/
├── dashboard/
│   └── page.tsx              # Main Dashboard page
└── analytics/
    └── page.tsx              # Main Analytics page (214 lines, client component)

components/analytics/
├── AnalyticsHeader.tsx       # Header with date range selector & export button
├── TabNav.tsx               # Tab navigation (Overview, Sites, Focus, Goals, AI)
├── KpiCard.tsx              # Key metric display cards
├── ActivityDistributionChart.tsx  # Bar chart for daily activity
├── CategoryBreakdown.tsx     # Semi-donut chart for category distribution
└── ActivityIntensityHeatmap.tsx   # Hourly activity heatmap grid
```

---

## API Endpoints

### 1. `/api/stats/summary` - Summary Statistics

**Purpose**: Get aggregate statistics for a selected date range.

**Query Parameters**:
- `from` (string, required): Start date (YYYY-MM-DD)
- `to` (string, required): End date (YYYY-MM-DD)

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
- `from` (string, required): Start date (YYYY-MM-DD)
- `to` (string, required): End date (YYYY-MM-DD)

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

**Purpose**: Compare current period stats with previous period (e.g., last 7 days vs previous 7 days).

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
    totalSeconds: number;
    totalSecondsPercent: number;
    totalVisits: number;
    totalVisitsPercent: number;
  };
}
```

---

## Date Range Options

The page supports three date range options, passed via URL searchParams:

| Range | Description | Previous Period |
|-------|-------------|-----------------|
| `7d`  | Last 7 days | Days 8-14 before today |
| `30d` | Last 30 days | Days 31-60 before today |
| `90d` | Last 90 days | Days 91-180 before today |

### `getDateRange(range: string)` Function

Located: `app/(dashboard)/analytics/page.tsx:24-73`

```typescript
function getDateRange(range: string) {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  
  let from: Date
  let to: Date = today
  let prevFrom: Date
  let prevTo: Date

  switch (range) {
    case '7d':
      from = new Date(today)
      from.setDate(from.getDate() - 7)
      prevFrom = new Date(from)
      prevFrom.setDate(prevFrom.getDate() - 7)
      prevTo = new Date(from)
      prevTo.setDate(prevTo.getDate() - 1)
      break
    case '30d':
      // ... similar pattern for 30 days
    case '90d':
      // ... similar pattern for 90 days
  }

  return {
    from: from.toISOString().split('T')[0],
    to: to.toISOString().split('T')[0],
    prevFrom: prevFrom.toISOString().split('T')[0],
    prevTo: prevTo.toISOString().split('T')[0],
  }
}
```

---

## Data Flow

1. **URL Param Resolution**: Uses React `use()` to resolve `searchParams` promise
2. **State Management**:
   - `range`: Selected date range ('7d', '30d', '90d')
   - `activeTab`: Current tab ('overview', 'sites', 'focus', 'goals', 'ai')
   - `isComparing`: Whether to show period comparison
   - `summary`, `heatmap`, `compare`: Fetched data
3. **Data Fetching**: `useEffect` triggers on `range` change, fetches from 3 APIs in parallel
4. **Data Transformation**:
   - `categoryData`: Aggregates `topSites` by category using `getCategoryForDomain()`
   - `chartData`: Maps `dailyTotals` with mock productive time (currently 70% of total)
5. **Rendering**: Passes transformed data to child components

---

## Components

### AnalyticsHeader

**Location**: `components/analytics/AnalyticsHeader.tsx`

**Props**:
```typescript
interface AnalyticsHeaderProps {
    range: string                    // Current date range ('7d', '30d', '90d', 'custom')
    onRangeChange: (range: string) => void
    onExport: () => void            // Currently shows alert('Exporting data...')
    isComparing: boolean            // Toggle for period comparison
    onCompareToggle: () => void
}
```

**Features**:
- Sticky header with backdrop blur
- Date range dropdown (Last 7 Days, Last 30 Days, Last 90 Days, Custom Range)
- Compare toggle switch
- Export button (placeholder)

---

### TabNav

**Location**: `components/analytics/TabNav.tsx`

**Props**:
```typescript
interface TabNavProps {
    activeTab: string
    onTabChange: (tab: string) => void
}
```

**Tabs**:
| Tab | ID | Notes |
|-----|-----|-------|
| Overview | `overview` | Default tab |
| Sites | `sites` | |
| Focus | `focus` | |
| Goals | `goals` | |
| AI | `ai` | Has Beta badge |

**Note**: Currently, the tab navigation doesn't change the view - it only sets state. Implementation needed to show different content per tab.

---

### KpiCard

**Location**: `components/analytics/KpiCard.tsx`

**Props**:
```typescript
interface KpiCardProps {
    label: string           // Card title (uppercase, monospace)
    value: string          // Main metric value
    subValue?: string      // Subtitle description
    trend?: {              // Optional trend indicator
        value: number      // Percentage change
        positive: boolean // Is change positive?
    }
    percentage?: string    // Optional percentage display when no trend
}
```

**Dashboard KpiCards**:

1. **Total Time**
   - Value: `formatDuration(summary.totalSeconds)`
   - SubValue: `Spent across ${summary.uniqueSites} sites`
   - Trend: Shows `% vs previous period` when comparing enabled

2. **Sites Visited**
   - Value: `summary.uniqueSites` as string
   - SubValue: `Unique domains active`
   - Trend: Shows visit change when comparing enabled

3. **Productive Time**
   - Value: `formatDuration(summary.totalSeconds * 0.68)` (mock 68% efficiency)
   - SubValue: `68% focus efficiency score`
   - Trend: Currently hardcoded to `{ value: 8.1, positive: true }`

4. **Daily Average**
   - Value: `formatDuration(totalSeconds / daysInRange)`
   - SubValue: `Stable vs previous period`
   - Percentage: `~0.0%`

---

### ActivityDistributionChart

**Location**: `components/analytics/ActivityDistributionChart.tsx`

**Props**:
```typescript
interface ActivityDistributionChartProps {
    data: Array<{
        date: string              // YYYY-MM-DD
        totalSeconds: number     // Total tracked time
        productiveSeconds: number // Productive time (currently mocked as 70%)
    }>
}
```

**Features**:
- Recharts BarChart with stacked bars
- X-axis: Weekday abbreviations
- Y-axis: Hours (formatted as "Xh")
- Tooltip: Shows formatted duration
- Legend: Total Time (indigo), Productive Time (emerald)
- Note: `productiveSeconds` is currently mocked at 70% of total

---

### CategoryBreakdown

**Location**: `components/analytics/CategoryBreakdown.tsx`

**Props**:
```typescript
interface CategoryBreakdownProps {
    categories: Array<{
        name: string       // Category name (Work, Entertainment, etc.)
        totalSeconds: number
        color: string     // Hex color code
        percentage: number // 0-100
    }>
    totalSites: number    // Total unique sites count
}
```

**Features**:
- Semi-donut chart using SVG
- Center displays total site count
- Horizontal bar list for each category
- Categories sorted by time (highest first)
- Smooth transition animations (1000ms)

**Categories**:
| Category | Color |
|----------|-------|
| Work | #6366f1 (Indigo) |
| Entertainment | #8b5cf6 (Purple) |
| Social | #a78bfa (Light Purple) |
| Education | #34d399 (Emerald) |
| News | #f59e0b (Amber) |
| Shopping | #ec4899 (Pink) |
| Health | #10b981 (Green) |
| Other | #6b7280 (Gray) |

---

### ActivityIntensityHeatmap

**Location**: `components/analytics/ActivityIntensityHeatmap.tsx`

**Props**:
```typescript
interface ActivityIntensityHeatmapProps {
    data: Array<{
        date: string       // YYYY-MM-DD
        hour: number      // 0-23
        totalSeconds: number
    }>
}
```

**Features**:
- 7-day rolling view (last 7 days with data)
- 24 columns (one per hour)
- Color intensity based on time spent:
  - 0% → `bg-gray-800`
  - 1-20% → `bg-blue-900/50`
  - 21-40% → `bg-blue-800`
  - 41-60% → `bg-blue-700`
  - 61-80% → `bg-blue-600`
  - 81-100% → `bg-blue-500` with glow effect
- Tooltip on hover shows exact duration
- X-axis labels: 00:00, 06:00, 12:00, 18:00, 23:59
- Row labels: Day abbreviations (MON, TUE, etc.)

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
- **Work**: github.com, notion.so, linear.app, jira.com, slack.com, figma.com, docs.google.com, etc.
- **Entertainment**: youtube.com, netflix.com, twitch.tv, reddit.com, disneyplus.com, spotify.com
- **Social**: twitter.com, x.com, facebook.com, instagram.com, linkedin.com, discord.com, tiktok.com
- **Education**: udemy.com, coursera.org, stackoverflow.com, medium.com, dev.to, wikipedia.org
- **News**: nytimes.com, bbc.com, cnn.com, theverge.com
- **Other**: Default fallback for unmatched domains

---

## Database Schema

### `dailyActivity` Table

```sql
daily_activity (
  id: uuid PRIMARY KEY,
  user_id: uuid REFERENCES users(id) ON DELETE CASCADE,
  domain: text NOT NULL,
  date: timestamp NOT NULL,
  time_seconds: integer DEFAULT 0,
  visit_count: integer DEFAULT 0,
  created_at: timestamp DEFAULT NOW(),
  updated_at: timestamp DEFAULT NOW()
)
-- Unique index: (user_id, domain, date)
```

### `hourlyActivity` Table

```sql
hourly_activity (
  user_id: uuid REFERENCES users(id) ON DELETE CASCADE,
  domain: text NOT NULL,
  date: timestamp NOT NULL,
  hour: integer NOT NULL, -- 0-23
  time_seconds: integer DEFAULT 0,
  session_count: integer DEFAULT 0,
  created_at: timestamp DEFAULT NOW(),
  updated_at: timestamp DEFAULT NOW()
)
-- Primary key: (user_id, domain, date, hour)
```

---

## Authentication

All stats API endpoints require authentication via the `requireAuth()` middleware:

```typescript
const authUser = await requireAuth(request.headers)
// Returns: { userId: string, ... }
```

The middleware extracts JWT from `Authorization: Bearer <token>` header.

---

## Common Patterns

### Adding a New KPI Card

1. Add state for new data (if not in existing API)
2. Add new `fetch()` call in `useEffect` if needed
3. Add new `KpiCard` in the KPI grid section
4. Configure trend logic based on `compare` data

### Modifying Date Range Logic

- Update `getDateRange()` function in `page.tsx`
- Ensure `prevFrom`/`prevTo` calculations maintain equal comparison periods
- Test edge cases: month boundaries, year boundaries

### Implementing Tab Content

Currently tabs don't change content. To implement:

1. Add conditional rendering based on `activeTab` state
2. Create new components for each tab's content
3. Pass relevant data to each component

### Changing Category Colors

Update `CATEGORY_COLORS` constant in `page.tsx`:

```typescript
const CATEGORY_COLORS: Record<string, string> = {
  Work: '#6366f1',
  Entertainment: '#8b5cf6',
  // ...
}
```

---

## Known Limitations / TODOs

1. **Productive Time**: Currently mocked at 70% of total time. Needs real calculation.
2. **Tab Navigation**: Tabs exist but don't change content.
3. **Export Button**: Currently just shows `alert('Exporting data...')`. Needs implementation.
4. **Custom Date Range**: Dropdown option exists but not implemented.
5. **AI Tab**: Tab exists with Beta badge but no content.

---

## Testing Considerations

- Mock API responses for unit tests
- Test with empty data states (no activity)
- Verify date range calculations for edge cases (month boundaries, leap years)
- Test category assignment for subdomain patterns
- Test heatmap rendering with varying data densities

---

## Related Pages

| Page | URL | Description |
|------|-----|-------------|
| Dashboard | `/dashboard` | Today's summary with real-time stats |
| Goals | `/goals` | Goal management |
| AI | `/ai` | AI insights and suggestions |
| Settings | `/settings` | User preferences |

---

## Related Files

| File | Purpose |
|------|---------|
| `app/(dashboard)/analytics/page.tsx` | Main Analytics page |
| `components/analytics/AnalyticsHeader.tsx` | Header with controls |
| `components/analytics/TabNav.tsx` | Tab navigation |
| `components/analytics/KpiCard.tsx` | KPI display card |
| `components/analytics/ActivityDistributionChart.tsx` | Bar chart component |
| `components/analytics/CategoryBreakdown.tsx` | Donut chart component |
| `components/analytics/ActivityIntensityHeatmap.tsx` | Heatmap component |
| `app/api/stats/summary/route.ts` | Summary API endpoint |
| `app/api/stats/heatmap/route.ts` | Heatmap API endpoint |
| `app/api/stats/compare/route.ts` | Comparison API endpoint |
| `lib/utils/time.ts` | Time formatting utilities |
| `lib/utils/categories.ts` | Domain categorization |
| `lib/db/schema.ts` | Database schema definitions |
| `lib/auth/middleware.ts` | Authentication middleware |
