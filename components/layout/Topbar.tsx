'use client'

import { DateRangePicker } from './DateRangePicker'

interface TopbarProps {
  title: string
  dateRange: string
  onDateRangeChange: (value: string) => void
  lastSynced?: string
}

export function Topbar({ title, dateRange, onDateRangeChange, lastSynced }: TopbarProps) {
  return (
    <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-gray-800 bg-gray-950/80 px-6 backdrop-blur-sm">
      <h1 className="text-xl font-semibold text-gray-100">{title}</h1>

      <div className="flex items-center gap-4">
        <DateRangePicker value={dateRange} onChange={onDateRangeChange} />

        <div className="flex items-center gap-2 text-xs text-gray-500">
          <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
          <span>{lastSynced || 'Synced just now'}</span>
        </div>
      </div>
    </header>
  )
}
