'use client'

import { StatCard } from './StatCard'
import { formatDuration } from '@/lib/utils/time'

interface TodaySummaryProps {
  totalSeconds: number
  totalVisits: number
  uniqueSites: number
  vsYesterday?: {
    seconds: number
    percent: number
  }
}

export function TodaySummary({ totalSeconds, totalVisits, uniqueSites, vsYesterday }: TodaySummaryProps) {
  const trend = vsYesterday ? (vsYesterday.percent > 0 ? 'up' : vsYesterday.percent < 0 ? 'down' : 'neutral') : undefined

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        label="Total Time"
        value={formatDuration(totalSeconds)}
        subValue={vsYesterday ? `${vsYesterday.percent > 0 ? '+' : ''}${vsYesterday.percent.toFixed(1)}% vs yesterday` : undefined}
        trend={trend}
      />
      <StatCard
        label="Sites Visited"
        value={uniqueSites.toString()}
        subValue="unique today"
      />
      <StatCard
        label="Total Visits"
        value={totalVisits.toString()}
      />
      <StatCard
        label="Avg per Site"
        value={uniqueSites > 0 ? formatDuration(Math.round(totalSeconds / uniqueSites)) : '0s'}
      />
    </div>
  )
}
