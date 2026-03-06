# AI Agent Documentation: Sites Page

This document provides comprehensive information for AI agents working with the Sites page.

---

## Overview

The Sites page (`app/(dashboard)/sites/page.tsx`) displays a paginated list of all tracked websites with search, sorting, and filtering capabilities. Users can see their browsing activity broken down by domain.

**URL**: `/sites`

---

## File Structure

```
app/(dashboard)/sites/
├── page.tsx              # Main Sites page (228 lines, client component)
└── [domain]/
    └── page.tsx          # Site detail page

app/api/stats/
├── sites/route.ts        # GET paginated sites list
└── domain/[domain]/route.ts  # GET single domain details
```

---

## API Endpoints

### 1. `/api/stats/sites` - Paginated Sites List

**GET** - List tracked sites with pagination

**Query Parameters**:
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | number | 1 | Page number |
| `from` | string | - | Start date (YYYY-MM-DD) |
| `to` | string | - | End date (YYYY-MM-DD) |
| `q` | string | - | Search query (domain filter) |
| `sort` | string | 'time' | Sort field: 'time', 'visits', 'recent' |

**Response**:
```typescript
{
  sites: Array<{
    domain: string;
    faviconUrl: string | null;
    totalSeconds: number;
    totalVisits: number;
    firstSeen: string;
    lastSeen: string;
  }>;
  total: number;      // Total matching sites
  page: number;       // Current page
  pages: number;      // Total pages
}
```

---

### 2. `/api/stats/domain/[domain]` - Single Domain Details

**GET** - Get detailed stats for a specific domain

**Query Parameters**:
- `from` (string): Start date
- `to` (string): End date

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

1. **URL Resolution**: Reads `page`, `q`, `sort`, `range` from URL searchParams
2. **State Management**:
   - `data`: SitesResponse with sites array and pagination info
   - `searchInput`: Current search input value
   - `loading`: Loading state
3. **Data Fetching**: Fetches from `/api/stats/sites` with query params
4. **URL Updates**: Updates URL when search/sort changes

---

## Features

### Search

- Real-time search by domain name
- Debounced to prevent excessive API calls
- Updates URL and triggers refetch

### Sorting

Options via dropdown:
| Value | Description |
|-------|-------------|
| `time` | Most time spent (default) |
| `visits` | Most visits |
| `recent` | Most recently visited |

### Pagination

- 20 sites per page
- Previous/Next buttons
- Shows current page and total pages

### Date Range

Filter sites by date range:
- Uses URL param `range` (e.g., `?range=7d`)
- Supported: `7d`, `30d`, `90d`
- Default: `7d`

---

## Components

### Pagination

```typescript
interface PaginationProps {
  page: number;
  pages: number;
  onPageChange: (page: number) => void;
}
```

**Layout**:
- Left: "Page X of Y" text
- Right: Previous/Next buttons (disabled at boundaries)

---

## Site Row Display

Each site displays:
- **Favicon**: Site icon (from faviconUrl or generated)
- **Domain**: Website domain name
- **Total Time**: Formatted duration (e.g., "2h 15m")
- **Visits**: Visit count
- **Last Seen**: Relative time (e.g., "2 hours ago")

---

## Database Schema

### `trackedSites` Table

```sql
tracked_sites (
  id: uuid PRIMARY KEY,
  user_id: uuid REFERENCES users(id) ON DELETE CASCADE,
  domain: text NOT NULL,
  favicon_url: text,
  total_seconds: integer NOT NULL DEFAULT 0,
  total_visits: integer NOT NULL DEFAULT 0,
  first_seen: timestamp NOT NULL,
  last_seen: timestamp NOT NULL,
  created_at: timestamp DEFAULT NOW(),
  updated_at: timestamp DEFAULT NOW()
)
-- Unique index: (user_id, domain)
```

### `dailyActivity` Table

```sql
daily_activity (
  id: uuid PRIMARY KEY,
  user_id: uuid REFERENCES users(id) ON DELETE CASCADE,
  domain: text NOT NULL,
  date: timestamp NOT NULL,
  time_seconds: integer NOT NULL DEFAULT 0,
  visit_count: integer NOT NULL DEFAULT 0,
  created_at: timestamp DEFAULT NOW(),
  updated_at: timestamp DEFAULT NOW()
)
-- Unique index: (user_id, domain, date)
```

---

## Utility Functions

### `formatDuration(seconds: number): string`

Located: `lib/utils/time.ts`

Converts seconds to human-readable format:
- `< 60s` → `Xs`
- `< 3600s` → `Xm Ys`
- `>= 3600s` → `Xh Ym`

---

## Common Patterns

### Navigating to Site Detail

1. User clicks on a site row
2. Navigate to `/sites/[domain]?from=X&to=Y`
3. Page fetches domain-specific stats

### Searching Sites

1. User types in search input
2. Form submit updates URL with `?q=searchterm&page=1`
3. Page fetches filtered results

### Changing Sort

1. User selects sort option from dropdown
2. URL updates with `?sort=visits`
3. Results re-fetched with new sort

---

## Known Limitations

1. **No bulk actions** - Can't select multiple sites
2. **No export** - Can't export sites data
3. **Pagination only** - No infinite scroll

---

## Related Pages

| Page | URL | Description |
|------|-----|-------------|
| Site Detail | `/sites/[domain]` | Detailed stats for single site |
| Dashboard | `/dashboard` | Top sites summary |
| Analytics | `/analytics` | Sites tab with more analytics |

---

## Related Files

| File | Purpose |
|------|---------|
| `app/(dashboard)/sites/page.tsx` | Main Sites page |
| `app/(dashboard)/sites/[domain]/page.tsx` | Site detail page |
| `app/api/stats/sites/route.ts` | Sites list API |
| `app/api/stats/domain/[domain]/route.ts` | Domain details API |
| `lib/utils/time.ts` | Time formatting |
