# Utilities Reference

This document provides a quick reference for all utility functions in Tracksy Web.

---

## Domain Utilities

### `cleanDomain(raw: string): string`

Located: `lib/utils/domain.ts`

Normalizes domain strings for consistent storage.

```typescript
cleanDomain('https://www.GITHUB.COM/')  // 'github.com'
cleanDomain('mail.google.com')            // 'mail.google.com'
cleanDomain('http://youtube.com/watch')  // 'youtube.com'
```

**Features**:
- Adds `https://` if missing
- Removes `www.` prefix
- Converts to lowercase
- Handles invalid input gracefully

---

## Category Utilities

### `getCategoryForDomain(domain: string): string`

Located: `lib/utils/categories.ts`

Returns the productivity category for a domain.

```typescript
getCategoryForDomain('github.com')      // 'Work'
getCategoryForDomain('youtube.com')     // 'Entertainment'
getCategoryForDomain('reddit.com')       // 'Entertainment'
getCategoryForDomain('discord.com')      // 'Social'
getCategoryForDomain('stackoverflow.com') // 'Education'
getCategoryForDomain('bbc.com')          // 'News'
getCategoryForDomain('random-site.com')  // 'Other'
```

**Categories**:
- `Work` - Productivity tools
- `Entertainment` - Video, streaming, games
- `Social` - Social networks
- `Education` - Learning platforms
- `News` - News sites
- `Other` - Default fallback

**Matching Logic**:
1. Exact match in `CATEGORY_MAP`
2. Subdomain check (e.g., `mail.google.com` → `Work`)
3. Regex pattern fallback

---

## Time Utilities

### `formatDuration(seconds: number): string`

Located: `lib/utils/time.ts`

Formats seconds into human-readable string.

```typescript
formatDuration(30)        // '30s'
formatDuration(90)        // '15m 0s'
formatDuration(3661)      // '1h 1m'
```

**Format**:
| Range | Format |
|-------|--------|
| < 60s | `Xs` |
| < 3600s | `Xm Ys` |
| >= 3600s | `Xh Ym` |

---

## Date Range Utilities

Located: `lib/utils/date-range.ts`

### `getDateRange(rangeValue: string): DateRangeResult`

Calculates date ranges for queries.

```typescript
getDateRange('1d')
// { from: '2024-01-15', to: '2024-01-15', prevFrom: '2024-01-14', prevTo: '2024-01-14' }

getDateRange('7d')
// { from: '2024-01-09', to: '2024-01-15', prevFrom: '2024-01-02', prevTo: '2024-01-08' }

getDateRange('30d')
// { from: '2024-12-17', to: '2024-01-15', prevFrom: '2024-11-17', prevTo: '2024-12-16' }
```

**Supported Range Values**:
| Value | Description |
|-------|-------------|
| `1d` | Today |
| `7d` | Last 7 days |
| `15d` | Last 15 days |
| `30d` | Last 30 days |
| `custom&from=X&to=Y` | Custom range |

**Return Type**:
```typescript
interface DateRangeResult {
  from: string      // YYYY-MM-DD
  to: string        // YYYY-MM-DD
  prevFrom: string  // Previous period start
  prevTo: string    // Previous period end
}
```

---

### `getDateRangeLabel(rangeValue: string): string`

Returns human-readable label.

```typescript
getDateRangeLabel('1d')   // 'Today'
getDateRangeLabel('7d')   // 'Last 7 days'
getDateRangeLabel('30d')  // 'Last 30 days'
```

---

### `parseRangeValue(value: string): ParsedRange`

Parses range value into structured object.

```typescript
parseRangeValue('7d')
// { type: 'preset', value: '7d' }

parseRangeValue('custom&from=2024-01-01&to=2024-01-15')
// { type: 'custom', value: 'custom&from=2024-01-01&to=2024-01-15', from: '2024-01-01', to: '2024-01-15' }
```

---

### `saveDateRangeToStorage(value: string): void`

Saves selected range to localStorage.

---

### `loadDateRangeFromStorage(): string | null`

Loads saved range from localStorage.

---

### `getDefaultDateRange(): string`

Returns default range (currently `'1d'`).

---

### `buildDateRangeUrl(rangeValue: string): string`

Builds URL query string from range value.

```typescript
buildDateRangeUrl('7d')  // '?range=7d'
buildDateRangeUrl('custom&from=2024-01-01&to=2024-01-15')
// '?range=custom&from=2024-01-01&to=2024-01-15'
```

---

## Usage in Components

All utilities are imported from `@/lib/utils`:

```typescript
import { cleanDomain } from '@/lib/utils/domain'
import { getCategoryForDomain } from '@/lib/utils/categories'
import { formatDuration } from '@/lib/utils/time'
import { getDateRange, getDefaultDateRange } from '@/lib/utils/date-range'
```

---

## Related Files

| File | Purpose |
|------|---------|
| `lib/utils/domain.ts` | Domain normalization |
| `lib/utils/categories.ts` | Category detection |
| `lib/utils/time.ts` | Time formatting |
| `lib/utils/date-range.ts` | Date range helpers |
