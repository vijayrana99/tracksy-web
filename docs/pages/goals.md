# AI Agent Documentation: Goals Page

This document provides comprehensive information for AI agents working with the Goals page.

---

## Overview

The Goals page (`app/(dashboard)/goals/page.tsx`) allows users to create, manage, and track productivity goals. Goals can target specific domains, categories, or total time, with various goal types (limits vs. minimums).

**URL**: `/goals`

---

## File Structure

```
app/(dashboard)/goals/
├── page.tsx              # Main Goals page (236 lines, client component)
└── components/
    └── goals/
        └── GoalForm.tsx  # Modal form for creating/editing goals

app/api/goals/
├── route.ts              # GET (list), POST (create)
├── [id]/route.ts         # PATCH (update), DELETE (delete)
└── progress/route.ts     # GET goal progress
```

---

## API Endpoints

### 1. `/api/goals` - Goals CRUD

**GET** - List all active goals

**Query Parameters**: None (uses date range from URL params)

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
    targetSeconds?: number;
    targetDays?: number;
    startsOn?: string;
    endsOn?: string;
    enabled: boolean;
    createdAt: string;
  }>;
}
```

**POST** - Create a new goal

**Request Body**:
```typescript
{
  goalType: 'daily_limit' | 'weekly_limit' | 'daily_minimum' | 'weekly_minimum' | 'streak';
  scope: 'domain' | 'category' | 'total';
  domain?: string;
  category?: string;
  label?: string;
  targetSeconds?: number;
  targetDays?: number;
  startsOn?: string;
  endsOn?: string;
}
```

---

### 2. `/api/goals/[id]` - Single Goal Operations

**PATCH** - Update a goal

**DELETE** - Delete a goal

---

### 3. `/api/goals/progress` - Goal Progress

**Query Parameters**:
- `from` (string): Start date (YYYY-MM-DD)
- `to` (string): End date (YYYY-MM-DD)

**Response**:
```typescript
{
  progress: Array<{
    goalId: string;
    actualValue: number;
    targetValue: number;
    isMet: boolean;
    periodStart: string;
    periodEnd: string;
  }>;
}
```

---

## Data Flow

1. **URL Param Resolution**: Uses React `use()` to resolve `searchParams` promise
2. **State Management**:
   - `goals`: Array of goal objects
   - `progress`: Array of progress objects
   - `formOpen`: Boolean for modal visibility
   - `editGoal`: Current goal being edited
3. **Data Fetching**: Two parallel fetches on mount and when dateRange changes:
   - `/api/goals` - All active goals
   - `/api/goals/progress?from=X&to=Y` - Progress for date range
4. **Data Transformation**: Goals are matched with progress by `goalId`
5. **Statistics Calculation**:
   - `successRate`: Percentage of on-track goals
   - `metCount`: Number of goals where `isMet === true`
   - `goals.length`: Total active goals

---

## Goal Status Logic

Located: `app/(dashboard)/goals/page.tsx:16-31`

```typescript
function goalStatus(goal, prog) {
  // No progress = On track (optimistic)
  if (!prog) return { label: 'On track', barColor: '#34d399', ... }

  const pct = (prog.actualValue / prog.targetValue) * 100
  const isLimit = goal.goalType.includes('limit')

  if (isLimit) {
    // Limit goals: want to stay UNDER target
    if (pct >= 100) return { label: 'Exceeded', barColor: '#ef4444', ... }
    if (pct >= 80) return { label: 'Near limit', barColor: '#f59e0b', ... }
    return { label: 'On track', barColor: '#34d399', ... }
  } else {
    // Minimum goals: want to reach/exceed target
    if (pct >= 100) return { label: 'Met', barColor: '#6366f1', ... }
    if (pct >= 50) return { label: 'In progress', barColor: '#f59e0b', ... }
    return { label: 'Behind', barColor: '#ef4444', ... }
  }
}
```

### Status Summary Table

| Goal Type | Progress | Status | Color |
|-----------|----------|--------|-------|
| Limit | 0-79% | On track | Emerald |
| Limit | 80-99% | Near limit | Amber |
| Limit | 100%+ | Exceeded | Red |
| Minimum | 0-49% | Behind | Red |
| Minimum | 50-99% | In progress | Amber |
| Minimum | 100%+ | Met | Indigo |
| No progress | - | On track | Emerald |

---

## Components

### GoalRow

Displays a single goal with progress bar.

**Props**:
```typescript
interface GoalRowProps {
  goal: {
    id: string;
    label?: string;
    domain?: string;
    category?: string;
    scope: 'domain' | 'category' | 'total';
    goalType: string;
    targetSeconds?: number;
  };
  prog?: {
    actualValue: number;
    targetValue: number;
  };
  onEdit: (goal: any) => void;
  onDelete: (id: string) => void;
}
```

**Layout**: 4-column grid
- Left: Color accent bar (status color)
- Center-left: Goal name, badges, scope indicator
- Center-right: Progress bar with actual/target values
- Right: Edit/Delete buttons (visible on hover)

---

### GoalForm (Modal)

Located: `components/goals/GoalForm.tsx`

**Props**:
```typescript
interface GoalFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;  // Callback to refresh goals list
  editGoal?: any | null;   // Null for create, object for edit
}
```

**Form Fields**:
1. **Goal Name** (optional) - Custom label
2. **Goal Type** - dropdown
   - `daily_limit` - Limit per day
   - `weekly_limit` - Limit per week
   - `daily_minimum` - Minimum per day
   - `weekly_minimum` - Minimum per week
   - `streak` - Consecutive days meeting criteria
3. **Scope** - dropdown
   - `domain` - Specific website
   - `category` - Category (Work, Social, etc.)
   - `total` - All time
4. **Target** - Input based on goal type
   - Duration: Hours + Minutes inputs
   - Streak: Days input
5. **Date Range** (optional)
   - Starts On - Date picker
   - Ends On - Date picker

---

## Date Range Support

The page supports date range filtering via URL params:

| Range | Description |
|-------|-------------|
| `7d` | Last 7 days |
| `30d` | Last 30 days |
| `90d` | Last 90 days |

Default: `7d`

Function: `getDateRange(range: string)` from `lib/utils/date-range.ts`

---

## Database Schema

### `userGoals` Table

```sql
user_goals (
  id: uuid PRIMARY KEY,
  user_id: uuid REFERENCES users(id) ON DELETE CASCADE,
  goal_type: text NOT NULL,        -- daily_limit, weekly_limit, daily_minimum, weekly_minimum, streak
  scope: text NOT NULL,            -- domain, category, total
  domain: text,                    -- Required if scope='domain'
  category: text,                  -- Required if scope='category'
  label: text,                     -- Optional custom name
  target_seconds: integer,          -- Duration target (seconds)
  target_days: integer,            -- Streak target (days)
  starts_on: timestamp,            -- Optional start date
  ends_on: timestamp,              -- Optional end date
  enabled: boolean DEFAULT true,
  created_at: timestamp DEFAULT NOW(),
  updated_at: timestamp DEFAULT NOW()
)
```

### `goalProgress` Table

```sql
goal_progress (
  id: uuid PRIMARY KEY,
  user_id: uuid REFERENCES users(id) ON DELETE CASCADE,
  goal_id: uuid REFERENCES user_goals(id) ON DELETE CASCADE,
  period_start: timestamp NOT NULL,
  period_end: timestamp NOT NULL,
  actual_value: integer NOT NULL,  -- Actual tracked value (seconds)
  target_value: integer NOT NULL,  -- Target value (seconds)
  is_met: boolean DEFAULT false,
  created_at: timestamp DEFAULT NOW(),
  updated_at: timestamp DEFAULT NOW()
)
-- Unique index: (user_id, goal_id, period_start, period_end)
```

---

## Common Patterns

### Creating a New Goal

1. User clicks "Create Goal" button
2. `GoalForm` opens with empty state (`editGoal === null`)
3. User fills form fields
4. On submit, POST to `/api/goals`
5. On success, `onSuccess` callback refreshes the list

### Editing a Goal

1. User hovers over goal row, clicks edit icon
2. `GoalForm` opens with `editGoal` populated
3. User modifies fields
4. On submit, PATCH to `/api/goals/[id]`
5. On success, `onSuccess` callback refreshes the list

### Deleting a Goal

1. User hovers over goal row, clicks delete icon
2. Confirmation dialog appears
3. On confirm, DELETE to `/api/goals/[id]`
4. On success, remove from local state

---

## Utility Functions

### `fmt(minutes: number): string`

Formats minutes to human-readable string.

```typescript
fmt(0)    // '0m'
fmt(45)   // '45m'
fmt(90)   // '1h 30m'
fmt(60)   // '1h'
```

---

## Known Limitations

1. **No goal duplication** - Can't copy/duplicate existing goals
2. **No bulk operations** - Can't enable/disable multiple goals at once
3. **Progress calculation** - Currently calculated on-demand, could be pre-computed
4. **Category validation** - Limited to predefined categories in GoalForm

---

## Related Pages

| Page | URL | Description |
|------|-----|-------------|
| Dashboard | `/dashboard` | Shows goal progress in summary |
| Analytics | `/analytics` | Goals tab with detailed analytics |

---

## Related Files

| File | Purpose |
|------|---------|
| `app/(dashboard)/goals/page.tsx` | Main Goals page |
| `components/goals/GoalForm.tsx` | Goal creation/edit modal |
| `app/api/goals/route.ts` | Goals CRUD API |
| `app/api/goals/progress/route.ts` | Goal progress API |
| `lib/db/schema.ts` | Database schema definitions |
