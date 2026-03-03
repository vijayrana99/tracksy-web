# Tracksy Dashboard Redesign Specification

## Project Overview

**Project:** Tracksy Dashboard  
**Framework:** Next.js 14 (App Router)  
**Styling:** Tailwind CSS  
**Charts:** Recharts 2.x  
**Database:** PostgreSQL with Drizzle ORM

---

## Current State

The existing dashboard (`app/(dashboard)/dashboard/page.tsx`) is a single `'use client'` component with:
- Basic stat cards (no proper trends)
- Broken hourly chart (incorrect data mapping)
- Minimal Pomodoro widget (no API integration)
- Basic goals display (no progress tracking)
- Single AI suggestion card
- No date range picker
- No weekly trend chart

**Goal:** Redesign to match the specification in `docs/plans/dashboard-redesign-spec.md`

---

## API Endpoints (Existing)

All endpoints are implemented and functional:

### Stats
```
GET /api/stats/summary?from=YYYY-MM-DD&to=YYYY-MM-DD
Returns: { totalSeconds, totalVisits, uniqueSites, dailyTotals[], topSites[] }

GET /api/stats/heatmap?from=YYYY-MM-DD&to=YYYY-MM-DD
Returns: { date, hour, totalSeconds, sessionCount }[]

GET /api/stats/sites?from=YYYY-MM-DD&to=YYYY-MM-DD&limit=5&sort=time
Returns: { domain, faviconUrl, totalSeconds, totalVisits, category }[]

GET /api/stats/compare?from=YYYY-MM-DD&to=YYYY-MM-DD&prevFrom=YYYY-MM-DD&prevTo=YYYY-MM-DD
Returns: { current: { totalSeconds, totalVisits }, previous: {}, delta: {} }
```

### Goals
```
GET /api/goals
Returns: { goals: { id, label, goalType, scope, domain, category, targetSeconds, targetDays, currentSeconds, isMet, isActive }[] }

GET /api/goals/progress?from=YYYY-MM-DD&to=YYYY-MM-DD
Returns: { progress: { goalId, actualValue, targetValue, isMet, date }[] }
```

### Focus Blocks
```
GET /api/focus/blocks?active=true&limit=2
Returns: { blocks: { id, label, scheduledStart, scheduledEnd, recurrence, blockedDomains[], adherenceScore }[] }

PATCH /api/focus/blocks/{id}
Body: { actualStart: ISO8601 }
```

### AI
```
GET /api/ai/insights?limit=1
Returns: { insights: { id, title, body, insightType, metricValue, savedByUser, dismissed, createdAt }[] }

PATCH /api/ai/insights/{id}
Body: { savedByUser: boolean } or { dismissed: boolean }

GET /api/ai/suggestions?status=pending&limit=5
Returns: { suggestions: { id, title, body, suggestionType, outcome, createdAt }[] }

PATCH /api/ai/suggestions/{id}
Body: { outcome: 'accepted' | 'dismissed' | 'snoozed', snoozeHours?, feedbackScore?, feedbackText? }
```

### Pomodoro
```
GET /api/pomodoro/sessions?from=YYYY-MM-DD&to=YYYY-MM-DD
Returns: { sessions: { id, startedAt, endedAt, cyclesCompleted, cyclesTarget, status }[] }

POST /api/pomodoro/sessions
Body: { startedAt, cyclesTarget, workSeconds, restSeconds }

PATCH /api/pomodoro/sessions/{id}
Body: { endedAt, cyclesCompleted, status: 'completed' | 'cancelled' }
```

---

## Page Architecture

### File: `app/(dashboard)/dashboard/page.tsx`

**Type:** Server Component (not 'use client')

**Data Fetching:** Parallel fetch with Promise.allSettled()

```typescript
export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const params = await searchParams
  const { from, to } = resolveDateRange(params) // defaults to today

  const [summary, heatmap, sites, goals, goalsProgress, insight, focusBlocks, pomoSessions] = 
    await Promise.allSettled([
      fetch(\`\${process.env.API_URL}/api/stats/summary?from=\${from}&to=\${to}\`),
      fetch(\`\${process.env.API_URL}/api/stats/heatmap?from=\${from}&to=\${to}\`),
      fetch(\`\${process.env.API_URL}/api/stats/sites?from=\${from}&to=\${to}&limit=5&sort=time\`),
      fetch(\`\${process.env.API_URL}/api/goals\`),
      fetch(\`\${process.env.API_URL}/api/goals/progress?from=\${from}&to=\${to}\`),
      fetch(\`\${process.env.API_URL}/api/ai/insights?limit=1\`),
      fetch(\`\${process.env.API_URL}/api/focus/blocks?active=true&limit=2\`),
      fetch(\`\${process.env.API_URL}/api/pomodoro/sessions?from=\${from}&to=\${to}\`),
    ])

  return <DashboardClient {...parsedData} />
}
```

---

## Components to Create

### 1. DashboardClient
**File:** `app/(dashboard)/dashboard/DashboardClient.tsx`  
**Type:** 'use client'  
**Purpose:** Receives server-fetched data, manages client state

**Props:**
```typescript
interface DashboardClientProps {
  summary: SummaryData
  heatmap: HeatmapData[]
  sites: SiteData[]
  goals: GoalData[]
  goalsProgress: ProgressData[]
  insight: Insight | null
  focusBlocks: FocusBlock[]
  pomoSessions: PomodoroSession[]
}
```

### 2. StatCard
**File:** `components/dashboard/StatCard.tsx`  
**Purpose:** Reusable stat display card

**Props:**
```typescript
interface StatCardProps {
  label: string
  value: string
  subValue?: string
  trend?: 'up' | 'down' | 'neutral'
  icon?: ReactNode
  iconColor?: string
  borderColor?: string
  onClick?: () => void
}
```

### 3. TotalTimeCard
**File:** `components/dashboard/TotalTimeCard.tsx`  
**Extends:** StatCard  
**Adds:** Trend comparison with previous period

### 4. GoalRateCard
**File:** `components/dashboard/GoalRateCard.tsx`  
**Purpose:** Shows goal completion percentage with donut ring

### 5. HourlyActivityChart
**File:** `components/charts/HourlyActivityChart.tsx`  
**Type:** 'use client'  
**Chart:** Recharts BarChart  
**Height:** 240px fixed

**Data:**
```typescript
{ hour: number; totalSeconds: number }[]
```

**Config:**
- X-axis: hours 0-23, show labels at 0, 6, 12, 18, 23
- Y-axis: minutes
- Bar color: #3B82F6, peak hour: #60A5FA
- Tooltip: dark theme, shows minutes and sessions

### 6. WeeklyTrendChart
**File:** `components/charts/WeeklyTrendChart.tsx`  
**Type:** 'use client'  
**Chart:** Recharts AreaChart  
**Height:** 200px fixed

**Data:**
```typescript
{ date: string; dayLabel: string; totalSeconds: number }[]
```

**Config:**
- Smooth area with gradient fill
- X-axis: Mon, Tue, Wed... (short day names)
- Y-axis: hours
- Today highlighted
- Tooltip: date, time, site count

### 7. TopSitesList
**File:** `components/dashboard/TopSitesList.tsx`  
**Purpose:** Shows top 5 sites with progress bars

**Data:**
```typescript
{ domain: string; faviconUrl?: string; totalSeconds: number; totalVisits: number }[]
```

### 8. GoalProgressPanel
**File:** `components/goals/GoalProgressPanel.tsx`  
**Purpose:** Shows goal progress with bars

**Data:**
```typescript
{ id: string; label: string; goalType: string; scope: string; domain?: string; category?: string; targetSeconds: number; actualSeconds: number; isMet: boolean }[]
```

**Color Logic:**
- Green (#22C55E): met = true
- Amber (#F59E0B): 80-99% of target
- Red (#EF4444): exceeded limit
- Blue (#3B82F6): minimum goals not met

### 9. InsightCard
**File:** `components/ai/InsightCard.tsx`  
**Purpose:** Shows AI insight of the day

**Data:**
```typescript
{ id: string; title: string; body: string; insightType: string; metricValue?: string; savedByUser: boolean; dismissed: boolean }
```

**Actions:**
- Save (PATCH with savedByUser: true)
- Dismiss (PATCH with dismissed: true)

### 10. FocusBlockCard
**File:** `components/focus/FocusBlockCard.tsx`  
**Purpose:** Shows upcoming focus blocks

**Data:**
```typescript
{ id: string; label: string; scheduledStart: string; scheduledEnd: string; recurrence: string; blockedDomains: string[] }[]
```

### 11. PomodoroWidget
**File:** `components/dashboard/PomodoroWidget.tsx`  
**Purpose:** Full-featured Pomodoro timer

**Features:**
- Timer display (MM:SS)
- Circular progress SVG
- Start/Pause/Reset/Skip controls
- Today's session count
- Work/Rest mode indicator
- API integration (POST/PATCH sessions)

### 12. RecentSuggestions
**File:** `components/ai/RecentSuggestions.tsx`  
**Purpose:** List of recent AI suggestions

**Data:**
```typescript
{ id: string; title: string; suggestionType: string; outcome: string; createdAt: string }[]
```

### 13. DateRangePicker
**File:** `components/layout/DateRangePicker.tsx`  
**Purpose:** Select date range, sync with URL

**Options:** Today, Yesterday, Last 7 Days, Last 30 Days

---

## Layout Specification

### Row 1: Stats (4 columns)
- Total Time (with trend)
- Sites Visited (with trend)
- Pomodoro Sessions (with progress bar)
- Goal Rate (with donut ring)

### Row 2: Activity
- Left (60%): Hourly Activity Chart
- Right (40%): Top Sites List

### Row 3: Trends
- Left (60%): Weekly Trend Chart
- Right (40%): Goal Progress Panel

### Row 4: AI + Focus
- Left (60%): AI Insight Card
- Right (40%): Focus Block Cards

### Row 5: Pomodoro + Suggestions
- Left (60%): Pomodoro Widget
- Right (40%): Recent Suggestions

---

## Responsive Breakpoints

**Desktop (≥1024px):** Full 2-column layout as specified  
**Tablet (640-1023px):** Single column, stacked sections  
**Mobile (<640px):** Single column, reduced chart heights (180px)

```tsx
// Grid classes
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
<div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
```

---

## Color System

| Token | Hex | Usage |
|-------|-----|-------|
| bg-base | #030712 | Page background |
| bg-card | #111827 | Card backgrounds |
| border-default | #1F2937 | Card borders |
| text-primary | #F9FAFB | Headlines, values |
| text-secondary | #9CA3AF | Labels |
| text-muted | #6B7280 | Placeholders |
| accent-blue | #3B82F6 | Primary charts |
| success-green | #22C55E | Goal met |
| warning-amber | #F59E0B | Near limit |
| danger-red | #EF4444 | Over limit |
| purple | #A78BFA | AI elements |
| teal | #2DD4BF | Pomodoro |

---

## Feature Flags

Use `lib/config.ts` feature flags to conditionally render widgets:

```typescript
import { config } from '@/lib/config'

// In components:
{config.features.goals && <GoalProgressPanel />}
{config.features.focusBlocks && <FocusBlockCard />}
{config.features.aiSuggestions && <InsightCard />}
{config.features.pomodoroSessions && <PomodoroWidget />}
```

---

## Empty States

| Widget | Message | CTA |
|--------|---------|-----|
| Top Sites | "No sites visited yet today" | None |
| Goals | "No goals set" | "+ Add Goal" → /goals |
| AI Insight | "Your AI insights will appear here" | None |
| Focus Blocks | "No focus blocks scheduled" | "+ Schedule Focus" → /focus |
| Pomodoro | "Pomodoro is disabled" | "Enable" → /settings/pomodoro |
| Suggestions | "No AI suggestions yet" | "Settings" → /settings/ai |

---

## Loading States

Use skeleton components that match final layout:

```tsx
function StatCardSkeleton() {
  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-4">
      <div className="h-4 w-16 bg-gray-800 animate-pulse rounded" />
      <div className="h-8 w-24 bg-gray-800 animate-pulse rounded mt-2" />
    </div>
  )
}
```

Wrap each widget in `<Suspense fallback={<Skeleton />}>` for parallel loading.

---

## Implementation Priority

1. **Week 1:** Server Component refactor, StatCards, DateRangePicker
2. **Week 2:** Charts (Hourly + Weekly), TopSites
3. **Week 3:** Goals Panel, Focus Blocks, AI Insight
4. **Week 4:** Pomodoro Widget, Suggestions, Polish

---

## Files to Create/Modify

### Create
- `app/(dashboard)/dashboard/DashboardClient.tsx`
- `components/dashboard/StatCard.tsx`
- `components/dashboard/TotalTimeCard.tsx`
- `components/dashboard/GoalRateCard.tsx`
- `components/dashboard/TopSitesList.tsx`
- `components/dashboard/PomodoroWidget.tsx`
- `components/charts/HourlyActivityChart.tsx`
- `components/charts/WeeklyTrendChart.tsx`
- `components/goals/GoalProgressPanel.tsx`
- `components/ai/InsightCard.tsx`
- `components/ai/RecentSuggestions.tsx`
- `components/focus/FocusBlockCard.tsx`
- `components/focus/ActiveBlockBanner.tsx`

### Modify
- `app/(dashboard)/dashboard/page.tsx` - Convert to Server Component
- `components/layout/DateRangePicker.tsx` - Add URL sync
- `lib/config.ts` - Ensure all feature flags exist

---

## Key Dependencies

Already in package.json:
- `recharts` - Charts
- `lucide-react` - Icons
- `clsx`, `tailwind-merge` - Styling utilities

---

## Notes for AI

1. Do NOT create DashboardDateContext - use URL params directly
2. Do NOT add confetti animations - keep it functional
3. Use existing API endpoints as specified
4. Focus on Server Component pattern for page.tsx
5. All chart components must be 'use client'
6. Use feature flags from config to hide/show widgets
7. Mobile: single column, reduced chart heights
