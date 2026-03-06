# AI Agent Documentation: AI Hub Page

This document provides comprehensive information for AI agents working with the AI Hub page.

---

## Overview

The AI Hub page (`app/(dashboard)/ai/page.tsx`) provides AI-powered insights about browsing patterns, wellbeing tracking, and actionable suggestions. It includes wellbeing check-ins, productivity insights, and AI-generated recommendations.

**URL**: `/ai`

---

## File Structure

```
app/(dashboard)/ai/
└── page.tsx              # Main AI Hub page (169 lines, client component)

app/api/ai/
├── insights/
│   ├── route.ts          # GET list insights
│   └── [id]/route.ts     # PATCH update insight (bookmark/dismiss)
├── suggestions/
│   ├── route.ts          # GET list suggestions
│   ├── [id]/route.ts     # PATCH/Dismiss suggestion
│   └── evaluate/route.ts # POST evaluate suggestion
├── intents/route.ts      # GET user intents
└── calendar/sync/route.ts # POST sync calendar data

app/api/wellbeing/
└── checkins/
    └── route.ts          # GET/POST wellbeing check-ins

components/
├── wellbeing/
│   ├── WellbeingChart.tsx
│   └── CheckinWidget.tsx
└── analytics/
    └── AIIntelligenceHub.tsx
```

---

## API Endpoints

### 1. `/api/ai/insights` - AI Insights

**GET** - List AI-generated insights

**Response**:
```typescript
{
  insights: Array<{
    id: string;
    insightType: string;
    title: string;
    body: string;
    generatedAt: string;
    bookmarked: boolean;
  }>;
}
```

**PATCH** - Update insight (bookmark/dismiss)

**Request Body**:
```typescript
{
  bookmarked?: boolean;
  dismissed?: boolean;
}
```

---

### 2. `/api/ai/suggestions` - AI Suggestions

**GET** - List active suggestions

**Query Parameters**:
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `status` | string | - | Filter: 'pending', 'accepted', 'dismissed' |
| `limit` | number | 10 | Max results |

**Response**:
```typescript
{
  suggestions: Array<{
    id: string;
    type: string;
    title: string;
    description: string;
    status: 'pending' | 'accepted' | 'dismissed';
    createdAt: string;
  }>;
}
```

---

### 3. `/api/ai/suggestions/[id]` - Single Suggestion

**PATCH** - Accept or dismiss suggestion

**Request Body**:
```typescript
{
  status: 'accepted' | 'dismissed';
}
```

---

### 4. `/api/wellbeing/checkins` - Wellbeing Check-ins

**GET** - List check-ins for date range

**Query Parameters**:
- `from` (string): Start date
- `to` (string): End date

**Response**:
```typescript
{
  checkins: Array<{
    id: string;
    mood: number;        // 1-5 scale
    energy: number;     // 1-5 scale
    notes?: string;
    createdAt: string;
  }>;
}
```

**POST** - Create a new check-in

**Request Body**:
```typescript
{
  mood: number;      // 1-5
  energy: number;   // 1-5
  notes?: string;
}
```

---

## Data Flow

1. **Initial Load**: Fetch 3 data sources in parallel:
   - `/api/ai/insights`
   - `/api/ai/suggestions`
   - `/api/wellbeing/checkins`
2. **State Management**:
   - `insights`: AI insights array
   - `suggestions`: Suggestions array
   - `checkins`: Wellbeing check-ins
   - `loading`: Loading state
3. **Date Range**: Supports date filtering via URL params

---

## Features

### Wellbeing Chart

Line chart showing mood and energy trends over time.

**Data Points**:
- Mood (1-5 scale)
- Energy (1-5 scale)
- Date

### Check-in Widget

Allows users to log their current mood and energy.

**Form Fields**:
- Mood: 5-point scale with emoji indicators
- Energy: 5-point scale
- Notes: Optional text field

### Recent Insights

Cards displaying AI-generated insights.

**Insight Types**:
- `trend` - Behavioral patterns
- `warning` - Potential issues
- `achievement` - Milestones
- `tip` - Productivity tips

**Actions**:
- Bookmark (save for later)
- Dismiss (hide)

### Suggestions

Actionable AI recommendations.

**Status Values**:
- `pending` - Awaiting user action
- `accepted` - User acted on it
- `dismissed` - User ignored

---

## Components

### WellbeingChart

Displays mood/energy trends.

```typescript
interface WellbeingChartProps {
  data: Array<{
    mood: number;
    energy: number;
    createdAt: string;
  }>;
}
```

### CheckinWidget

Form for logging mood/energy.

```typescript
interface CheckinWidgetProps {
  onSuccess: () => void;  // Refresh check-ins after submission
}
```

---

## Database Schema

### `aiInsights` Table

```sql
ai_insights (
  id: uuid PRIMARY KEY,
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  insight_type: text NOT NULL,
  title: text NOT NULL,
  body: text NOT NULL,
  generated_at: timestamp NOT NULL,
  bookmarked: boolean DEFAULT false,
  dismissed: boolean DEFAULT false,
  created_at: timestamp DEFAULT NOW()
)
-- Index on user_id, generated_at
```

### `aiSuggestions` Table

```sql
ai_suggestions (
  id: uuid PRIMARY KEY,
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  type: text NOT NULL,
  title: text NOT NULL,
  description: text,
  status: text DEFAULT 'pending',
  created_at: timestamp DEFAULT NOW(),
  updated_at: timestamp DEFAULT NOW()
)
-- Index on user_id, status
```

### `wellbeingCheckins` Table

```sql
wellbeing_checkins (
  id: uuid PRIMARY KEY,
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  mood: integer NOT NULL,     -- 1-5
  energy: integer NOT NULL,  -- 1-5
  notes: text,
  created_at: timestamp DEFAULT NOW()
)
-- Index on user_id, created_at
```

---

## Common Patterns

### Creating a Check-in

1. User fills mood/energy sliders
2. Optional: adds notes
3. Submits → POST to `/api/wellbeing/checkins`
4. On success → refreshes check-ins list

### Accepting a Suggestion

1. User clicks "Accept" on suggestion card
2. PATCH to `/api/ai/suggestions/[id]` with `{ status: 'accepted' }`
3. Suggestion moves to accepted section

### Bookmarking an Insight

1. User clicks bookmark icon on insight
2. PATCH to `/api/ai/insights/[id]` with `{ bookmarked: true }`
3. Insight shows bookmarked state

---

## Related Pages

| Page | URL | Description |
|------|-----|-------------|
| Dashboard | `/dashboard` | Shows AI suggestions in summary |
| Analytics | `/analytics` | AI tab with more details |

---

## Related Files

| File | Purpose |
|------|---------|
| `app/(dashboard)/ai/page.tsx` | Main AI Hub page |
| `app/api/ai/insights/route.ts` | Insights API |
| `app/api/ai/suggestions/route.ts` | Suggestions API |
| `app/api/wellbeing/checkins/route.ts` | Wellbeing API |
| `components/wellbeing/WellbeingChart.tsx` | Chart component |
| `components/wellbeing/CheckinWidget.tsx` | Check-in form |
