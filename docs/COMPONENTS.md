# UI Components Library

This document provides a reference for all reusable UI components.

---

## Base Components

Located: `components/ui/`

---

## Button

Located: `components/ui/Button.tsx`

A versatile button component with variants and sizes.

```tsx
import { Button } from '@/components/ui/Button'
```

### Props

```typescript
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
}
```

### Variants

| Variant | Description |
|---------|-------------|
| `primary` | Blue background, white text |
| `secondary` | Gray background |
| `danger` | Red background for destructive actions |
| `ghost` | Transparent with hover effect |

### Sizes

| Size | Padding | Font |
|------|---------|------|
| `sm` | 3px 12px | 14px |
| `md` | 4px 16px | 14px |
| `lg` | 6px 24px | 16px |

### Usage

```tsx
<Button>Default</Button>
<Button variant="secondary">Secondary</Button>
<Button variant="danger" size="sm">Delete</Button>
<Button loading>Processing...</Button>
<Button disabled>Disabled</Button>
```

---

## Input

Located: `components/ui/Input.tsx`

Text input with label and error handling.

```tsx
import { Input } from '@/components/ui/Input'
```

### Props

```typescript
interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  helperText?: string
}
```

### Usage

```tsx
<Input 
  label="Email" 
  type="email" 
  placeholder="you@example.com" 
/>

<Input 
  label="Password" 
  type="password" 
  error="Password is required" 
/>
```

---

## Modal

Located: `components/ui/Modal.tsx`

A dialog overlay component.

```tsx
import { Modal, ConfirmModal } from '@/components/ui/Modal'
```

### Modal Props

```typescript
interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  children: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg'
}
```

### Size Options

| Size | Max Width |
|------|-----------|
| `sm` | 384px |
| `md` | 448px |
| `lg` | 672px |

### Usage

```tsx
<Modal 
  isOpen={isOpen} 
  onClose={() => setIsOpen(false)}
  title="Edit Profile"
  footer={
    <>
      <Button variant="ghost" onClick={close}>Cancel</Button>
      <Button onClick={save}>Save</Button>
    </>
  }
>
  <p>Modal content here...</p>
</Modal>
```

---

## ConfirmModal

A pre-styled confirmation dialog.

### Props

```typescript
interface ConfirmModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  variant?: 'danger' | 'primary'
  loading?: boolean
}
```

### Usage

```tsx
<ConfirmModal
  isOpen={showConfirm}
  onClose={() => setShowConfirm(false)}
  onConfirm={handleDelete}
  title="Delete Goal"
  message="Are you sure you want to delete this goal? This action cannot be undone."
  confirmText="Delete"
/>
```

---

## Card

Located: `components/ui/Card.tsx`

Container component for grouping content.

```tsx
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
```

### Usage

```tsx
<Card>
  <CardHeader>
    <CardTitle>Title</CardTitle>
  </CardHeader>
  <CardContent>
    Content here
  </CardContent>
</Card>
```

---

## Badge

Located: `components/ui/Badge.tsx`

Small status indicator.

```tsx
import { Badge } from '@/components/ui/Badge'
```

### Usage

```tsx
<Badge>Default</Badge>
<Badge variant="success">Active</Badge>
<Badge variant="warning">Pending</Badge>
<Badge variant="danger">Error</Badge>
```

---

## Table

Located: `components/ui/Table.tsx`

Data table components.

```tsx
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
```

### Usage

```tsx
<Table>
  <TableHeader>
    <TableRow>
      <TableHead>Name</TableHead>
      <TableHead>Value</TableHead>
    </TableRow>
  </TableHeader>
  <TableBody>
    <TableRow>
      <TableCell>Item 1</TableCell>
      <TableCell>100</TableCell>
    </TableRow>
  </TableBody>
</Table>
```

---

## Toast

Located: `components/ui/Toast.tsx`

Notification component.

```tsx
import { useToast } from '@/components/ui/Toast'
```

### Usage

```tsx
const { toast } = useToast()

toast({ title: 'Success', description: 'Item saved' })
toast({ title: 'Error', variant: 'destructive' })
```

---

## DatePicker

Located: `components/ui/DatePicker.tsx`

Date selection component.

```tsx
import { DatePickerInput } from '@/components/ui/DatePicker'
```

### Props

```typescript
interface DatePickerInputProps {
  value?: string
  onChange: (value: string) => void
  placeholder?: string
  minDate?: Date
  maxDate?: Date
}
```

---

## Chart Components

Located: `components/charts/`

### Available Charts

| Component | Description |
|-----------|-------------|
| `TrendLineChart` | Line chart for trends |
| `DailyBarChart` | Bar chart for daily data |
| `ActivityHeatmap` | Heatmap visualization |
| `TopSitesPie` | Pie chart for site breakdown |
| `ComparisonCard` | Side-by-side comparison |

---

## Layout Components

Located: `components/layout/`

### Available Components

| Component | Description |
|-----------|-------------|
| `Sidebar` | Navigation sidebar |
| `Topbar` | Top navigation bar |
| `DateRangePicker` | Date range selector |

---

## Feature Components

### Dashboard

| Component | Description |
|-----------|-------------|
| `StatCard` | Metric display card |
| `TopSitesList` | List of top sites |
| `TodaySummary` | Today's overview |
| `PomodoroWidget` | Pomodoro timer |

### Analytics

| Component | Description |
|-----------|-------------|
| `KpiCard` | KPI display |
| `ActivityDistributionChart` | Daily activity bars |
| `CategoryBreakdown` | Category donut chart |
| `ActivityIntensityHeatmap` | Hourly heatmap |

### Settings

| Component | Description |
|-----------|-------------|
| `BlockedList` | Blocked sites list |
| `CategorySelect` | Category picker |
| `DomainInput` | Domain input with validation |
| `TimeLimitRow` | Time limit setting |
| `SyncStatusBadge` | Sync status indicator |

---

## Component Patterns

### Loading States

```tsx
// Button with loading
<Button loading>Processing...</Button>

// Skeleton (recommended for content)
<div className="animate-pulse">
  <div className="h-4 bg-gray-800 rounded w-3/4"></div>
</div>
```

### Responsive Design

```tsx
// Mobile-first: base classes for mobile, md/lg for larger
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4">
```

---

## Related Files

| File | Purpose |
|------|---------|
| `components/ui/Button.tsx` | Button component |
| `components/ui/Input.tsx` | Input component |
| `components/ui/Modal.tsx` | Modal component |
| `components/ui/Card.tsx` | Card component |
| `components/ui/Badge.tsx` | Badge component |
| `components/ui/Table.tsx` | Table component |
| `components/ui/Toast.tsx` | Toast component |
| `components/ui/DatePicker.tsx` | Date picker |
| `components/charts/*` | Chart components |
| `components/layout/*` | Layout components |
