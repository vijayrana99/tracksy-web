# AI Agent Documentation: Focus Page

This document provides comprehensive information for AI agents working with the Focus page.

---

## Overview

The Focus page (`app/(dashboard)/focus/page.tsx`) is the core productivity feature. It allows users to create focus blocks with scheduled sessions, manage distraction blocking (sites and categories), track adherence scores, and view focus history with productivity metrics.

**URL**: `/focus`

---

## File Structure

```
app/(dashboard)/focus/
└── page.tsx              # Main Focus page (740 lines, client component)

app/api/focus/
├── blocks/
│   ├── route.ts          # GET (list), POST (create)
│   └── [id]/
│       └── route.ts      # PATCH (update), DELETE (delete)
├── blocks/next/route.ts  # GET next scheduled block

components/
├── focus/
│   └── FocusBlockForm.tsx  # Modal form for creating/editing blocks
└── ui/
    └── DatePicker.tsx      # Date picker component
```

---

## Core Concepts

### Focus Block

A scheduled period of focused work with:
- **Schedule**: Start/end times (one-time or recurring)
- **Intent**: What the user plans to accomplish
- **Blocking**: Sites/categories to block during the block
- **Adherence**: Score measuring how well the user stayed focused

### Adherence Score

A percentage (0-100) measuring focus quality:
- **100%**: No blocked sites visited
- **Lower**: Time spent on blocked sites during the block
- Calculated by `lib/ai/evaluator.ts`

---

## API Endpoints

### 1. `/api/focus/blocks` - Focus Blocks CRUD

**GET** - List all focus blocks

**Query Parameters**: None

**Response**:
```typescript
{
  blocks: Array<{
    id: string;
    label: string | null;
    intentText: string | null;
    scheduledStart: string;
    scheduledEnd: string;
    actualStart: string | null;
    actualEnd: string | null;
    recurrence: string | null;
    recurrenceDayOfWeek: number | null;
    blockedCategories: string[] | null;
    blockedDomains: string[] | null;
    adherenceScore: number | null;
    distractionSeconds: number | null;
    enabled: boolean;
    createdAt: string;
  }>;
}
```

**POST** - Create a new focus block

**Request Body**:
```typescript
{
  label?: string;
  intentText?: string;
  scheduledStart: string;  // ISO datetime
  scheduledEnd: string;    // ISO datetime
  recurrence?: 'none' | 'daily' | 'weekly';
  recurrenceDayOfWeek?: number;  // 0-6 (Sun-Sat)
  blockedCategories?: string[];
  blockedDomains?: string[];
}
```

---

### 2. `/api/focus/blocks/[id]` - Single Block Operations

**PATCH** - Update a focus block

**Request Body**:
```typescript
{
  label?: string;
  intentText?: string;
  scheduledStart?: string;
  scheduledEnd?: string;
  recurrence?: 'none' | 'daily' | 'weekly';
  recurrenceDayOfWeek?: number;
  blockedCategories?: string[];
  blockedDomains?: string[];
  enabled?: boolean;
}
```

**DELETE** - Delete a focus block

---

### 3. `/api/focus/blocks/next` - Next Scheduled Block

**GET** - Get the next upcoming or active block

**Response**:
```typescript
{
  block: FocusBlock | null;
}
```

---

## Data Flow

1. **Initial Load**: Fetch all focus blocks from `/api/focus/blocks`
2. **State Management**:
   - `blocks`: All focus blocks
   - `activeBlock`: Currently active session
   - `scheduledBlock`: Next upcoming block
   - `formOpen`: Modal visibility
   - `editBlock`: Block being edited
3. **Block Categorization**:
   - `activeBlocks`: Blocks with `actualStart` but no `actualEnd`
   - `scheduledBlocks`: Future blocks (no `actualStart`)
   - `completedBlocks`: Past blocks (has `actualEnd`)
4. **Session Management**:
   - Start session: PATCH block with `actualStart`
   - End session: PATCH block with `actualEnd`, triggers adherence calculation

---

## Key Components

### BlockingEditor

Used in both the active session card and the form to manage blocked sites/categories.

**Props**:
```typescript
interface BlockingEditorProps {
  blockedSites: string[];
  blockedCategories: string[];
  onSitesChange: (sites: string[]) => void;
  onCatsChange: (cats: string[]) => void;
}
```

**Features**:
- Add sites by typing domain
- Quick-add common sites (YouTube, Twitter, Reddit, etc.)
- Toggle categories (Entertainment, Social, News, etc.)
- Remove sites/categories with X button

---

### ActiveSessionCard

Displayed when a focus session is in progress.

**Features**:
- Countdown timer showing time remaining
- Intent text display
- Pause/Resume functionality
- End session button
- Blocked sites/categories display

---

### ScheduledSessionCard

Shows upcoming focus blocks.

**Features**:
- Scheduled time display
- Intent preview
- Blocked sites/categories
- Start early option
- Edit/Delete actions

---

### AdherenceSection

Shows historical adherence metrics.

**Metrics**:
- **Adherence Rate**: Percentage of time stayed focused
- **Streak**: Consecutive sessions at 90%+
- **Recent Sessions**: Last N blocks with scores

---

## Categories

Blocked categories with metadata:

```typescript
const CATEGORIES = [
  'Entertainment', 'Social', 'News', 
  'Shopping', 'Education', 'Work', 'Other'
]

const CAT_META = {
  Entertainment: { color: '#8b5cf6', bg: 'bg-violet-500/15', text: 'text-violet-400' },
  Social: { color: '#a78bfa', bg: 'bg-purple-400/15', text: 'text-purple-400' },
  News: { color: '#f59e0b', bg: 'bg-amber-500/15', text: 'text-amber-400' },
  Shopping: { color: '#ec4899', bg: 'bg-pink-500/15', text: 'text-pink-400' },
  Education: { color: '#34d399', bg: 'bg-emerald-500/15', text: 'text-emerald-400' },
  Work: { color: '#6366f1', bg: 'bg-indigo-500/15', text: 'text-indigo-400' },
  Other: { color: '#6b7280', bg: 'bg-gray-500/15', text: 'text-gray-400' },
}
```

---

## Common Sites

Quick-add buttons for blocking:

```typescript
const COMMON_SITES = [
  'youtube.com', 'twitter.com', 'reddit.com', 
  'instagram.com', 'tiktok.com', 'facebook.com'
]
```

---

## Helper Functions

### `useCountdown(targetMs, paused)`

Custom hook for countdown timer.

```typescript
const { display, totalSec } = useCountdown(targetMs, paused)
// display: "01:23:45" format
// totalSec: seconds remaining
```

### `fmt(minutes)`

Format minutes to readable string.

```typescript
fmt(0)    // '0m'
fmt(45)   // '45m'
fmt(90)   // '1h 30m'
fmt(60)   // '1h'
```

### `fmtDate(dateString)`

Format datetime for display.

```typescript
fmtDate('2024-01-15T09:00:00Z')
// Returns: "1/15/2024 @ 9:00 AM"
```

---

## Database Schema

### `focusBlocks` Table

```sql
focus_blocks (
  id: uuid PRIMARY KEY,
  user_id: uuid REFERENCES users(id) ON DELETE CASCADE,
  label: text,                              -- Optional name
  intent_text: text,                         -- User's focus intention
  scheduled_start: timestamp NOT NULL,       -- When block should start
  scheduled_end: timestamp NOT NULL,         -- When block should end
  actual_start: timestamp,                   -- When user actually started
  actual_end: timestamp,                    -- When user ended
  recurrence: text,                         -- 'none', 'daily', 'weekly'
  recurrence_day_of_week: integer,          -- 0-6 for weekly
  blocked_categories: jsonb,                -- Array of category names
  blocked_domains: jsonb,                   -- Array of domain strings
  adherence_score: integer,                 -- 0-100 percentage
  distraction_seconds: integer,              -- Seconds on blocked sites
  enabled: boolean DEFAULT true,
  created_at: timestamp DEFAULT NOW(),
  updated_at: timestamp DEFAULT NOW()
)
-- Indexes on user_id, scheduled_start, enabled
```

---

## Adherence Calculation

Located: `lib/ai/evaluator.ts`

```
adherenceScore = max(0, 100 - floor((distractionSeconds / totalDurationSeconds) * 100))
```

Where `distractionSeconds` is total time spent on blocked domains/categories during the focus block.

---

## Session Lifecycle

1. **Scheduled**: Block exists with `scheduledStart`/`scheduledEnd`
2. **Active**: User clicks "Start" → `actualStart` set to now
3. **Paused**: User clicks "Pause" → timer paused
4. **Ended**: User clicks "End" or timer expires → `actualEnd` set
5. **Calculated**: Adherence score computed and stored
6. **Completed**: Moved to history

---

## Related Pages

| Page | URL | Description |
|------|-----|-------------|
| Dashboard | `/dashboard` | Shows active focus block |
| Analytics | `/analytics` | Focus tab with detailed stats |

---

## Related Files

| File | Purpose |
|------|---------|
| `app/(dashboard)/focus/page.tsx` | Main Focus page |
| `components/focus/FocusBlockForm.tsx` | Block creation/edit modal |
| `app/api/focus/blocks/route.ts` | Blocks CRUD API |
| `app/api/focus/blocks/[id]/route.ts` | Single block API |
| `lib/ai/evaluator.ts` | Adherence calculation |
| `lib/db/schema.ts` | Database schema |
