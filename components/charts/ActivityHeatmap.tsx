'use client'

import { formatDuration } from '@/lib/utils/time'

interface HeatmapData {
  date: string
  hour: number
  totalSeconds: number
  sessionCount: number
}

interface ActivityHeatmapProps {
  data: HeatmapData[]
}

export function ActivityHeatmap({ data }: ActivityHeatmapProps) {
  const dates = Array.from(new Set(data.map(d => d.date))).sort()
  const hours = Array.from({ length: 24 }, (_, i) => i)

  const maxSeconds = Math.max(...data.map(d => d.totalSeconds), 1)

  const getIntensity = (seconds: number): string => {
    if (seconds === 0) return 'bg-gray-800'
    const ratio = seconds / maxSeconds
    if (ratio < 0.2) return 'bg-blue-900'
    if (ratio < 0.4) return 'bg-blue-700'
    if (ratio < 0.6) return 'bg-blue-500'
    if (ratio < 0.8) return 'bg-blue-400'
    return 'bg-blue-300'
  }

  const getValue = (date: string, hour: number): number => {
    const item = data.find(d => d.date === date && d.hour === hour)
    return item?.totalSeconds || 0
  }

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[800px]">
        <div className="flex">
          <div className="w-12 shrink-0" />
          <div className="flex-1 flex">
            {hours.filter((_, i) => i % 3 === 0).map(hour => (
              <div key={hour} className="flex-1 text-center text-xs text-gray-500">
                {hour}:00
              </div>
            ))}
          </div>
        </div>
        
        <div className="space-y-1 mt-2">
          {dates.map(date => (
            <div key={date} className="flex items-center gap-1">
              <div className="w-12 shrink-0 text-xs text-gray-500">
                {new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </div>
              <div className="flex-1 flex gap-0.5">
                {hours.map(hour => {
                  const seconds = getValue(date, hour)
                  return (
                    <div
                      key={hour}
                      className={`flex-1 h-6 rounded-sm ${getIntensity(seconds)} transition-colors`}
                      title={`${date} ${hour}:00 - ${formatDuration(seconds)}`}
                    />
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-end gap-2 mt-4">
          <span className="text-xs text-gray-500">Less</span>
          <div className="flex gap-0.5">
            {['bg-gray-800', 'bg-blue-900', 'bg-blue-700', 'bg-blue-500', 'bg-blue-400', 'bg-blue-300'].map((color, i) => (
              <div key={i} className={`w-4 h-4 rounded-sm ${color}`} />
            ))}
          </div>
          <span className="text-xs text-gray-500">More</span>
        </div>
      </div>
    </div>
  )
}
