# Analytics Tabs

This document describes the analytics tab components used in the Analytics page.

---

## Overview

The Analytics page (`/analytics`) uses tabbed navigation to show different views:

- **Overview** - Default summary view
- **Sites** - Detailed site breakdown
- **Focus** - Focus session analytics
- **Goals** - Goal progress and tracking
- **AI** - AI insights (Beta)

---

## Sites Tab

Located: `components/analytics/SitesTab.tsx`

Detailed breakdown of browsing activity by site.

### Features

1. **Category Filter**
   - Filter sites by category (Work, Entertainment, Social, etc.)
   - "All" shows all sites

2. **Site Metrics**
   - Total time per site
   - Visit count
   - Average session length
   - Longest session
   - Percentage of total time

3. **Trend Indicators**
   - New sites (first seen in period)
   - Delta vs previous period

4. **Daily Breakdown Chart**
   - Bar chart showing daily totals
   - Stacked by category

### Types

```typescript
interface SiteActivity {
  domain: string;
  category: string;
  totalSeconds: number;
  visits: number;
  avgSession: number;
  longestSession: number;
  pct: number;           // Percentage of total
  delta: number;        // Change from previous period
  isNew: boolean;
  firstSeen: string;
  trend?: number[];     // Array of daily values
}
```

### Category Colors

```typescript
const CAT = {
  Work: { color: '#6366f1' },
  Entertainment: { color: '#8b5cf6' },
  Social: { color: '#a78bfa' },
  Education: { color: '#34d399' },
  News: { color: '#f59e0b' },
  Shopping: { color: '#ec4899' },
  Other: { color: '#6b7280' },
}
```

---

## Focus Tab

Located: `components/analytics/FocusTab.tsx`

Analytics for focus sessions and productivity.

### Features

1. **Focus Score Gauge**
   - SVG gauge showing 0-100 score
   - Color coded: Green (70+), Amber (40-69), Red (<40)
   - Delta vs previous period

2. **Focus Metrics**
   - Total focus time
   - Average session length
   - Sessions completed
   - Adherence rate

3. **Daily Focus Chart**
   - Area chart of daily focus time
   - Shows productivity trends

4. **Session History**
   - List of recent focus sessions
   - Intent, duration, adherence

### Focus Score Calculation

```
Focus Score = weighted average of:
- Adherence Rate (how well stayed on task)
- Session Completion Rate
- Streak Days
```

---

## Goals Tab

Located: `components/analytics/GoalsTab.tsx`

Detailed goal tracking and progress visualization.

### Features

1. **Goal Cards**
   - Visual progress bars
   - Status indicators (achieved, on track, at risk, failed)
   - Streak tracking

2. **Goal Types**
   - `limit` - Stay under a threshold
   - `target` - Reach a minimum
   - `ratio` - Maintain a ratio
   - `streak` - Consecutive days meeting criteria
   - `reduction` - Reduce by percentage

3. **Goal Metrics**
   - Current value vs target
   - Progress percentage
   - Streak count
   - Longest streak

4. **History Charts**
   - Line chart of progress over time
   - Daily achievement markers

### Types

```typescript
interface Goal {
  id: string;
  label: string;
  type: 'limit' | 'target' | 'ratio' | 'streak' | 'reduction';
  periodType: 'daily' | 'weekly' | 'monthly';
  domain: string | null;
  category: string | null;
  targetValue: number;
  currentValue: number;
  unit: 'seconds' | 'percentage' | 'days' | 'count';
  streak: number;
  longestStreak?: number;
  history: { date: string, value: number, met: boolean }[];
}
```

### Goal Status Logic

```typescript
function goalStatus(goal) {
  if (type === 'limit')
    return currentValue <= targetValue ? 'on_track' : 'failed'
  
  if (type === 'target')
    return currentValue >= targetValue ? 'achieved' 
         : currentValue >= targetValue * 0.75 ? 'on_track' 
         : 'at_risk'
  
  if (type === 'streak')
    return streak >= 5 ? 'on_track'
         : streak >= 2 ? 'at_risk'
         : 'failed'
}
```

---

## Usage in Analytics Page

The tab components are rendered based on active tab state:

```tsx
// In app/(dashboard)/analytics/page.tsx
const [activeTab, setActiveTab] = useState('overview')

// ...

return (
  <TabNav activeTab={activeTab} onTabChange={setActiveTab} />
  
  {activeTab === 'overview' && <OverviewContent />}
  {activeTab === 'sites' && <SitesTab data={summary} />}
  {activeTab === 'focus' && <FocusTab data={focusData} />}
  {activeTab === 'goals' && <GoalsTab data={goalsData} />}
  {activeTab === 'ai' && <AIIntelligenceHub />}
)
```

---

## Data Fetching

Each tab fetches its own data via API:

| Tab | API Endpoint |
|-----|--------------|
| Sites | `/api/stats/sites` |
| Focus | `/api/stats/focus` |
| Goals | `/api/goals`, `/api/goals/progress` |
| AI | `/api/ai/insights`, `/api/ai/suggestions` |

---

## Related Files

| File | Purpose |
|------|---------|
| `app/(dashboard)/analytics/page.tsx` | Main analytics page |
| `components/analytics/SitesTab.tsx` | Sites breakdown |
| `components/analytics/FocusTab.tsx` | Focus analytics |
| `components/analytics/GoalsTab.tsx` | Goals tracking |
| `components/analytics/AIIntelligenceHub.tsx` | AI insights |
