'use client'

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { formatDuration } from '@/lib/utils/time'

interface TrendLineChartProps {
  data: Array<{
    date: string
    value: number
  }>
  color?: string
  showArea?: boolean
}

export function TrendLineChart({ data, color = '#3b82f6', showArea = true }: TrendLineChartProps) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
        <XAxis
          dataKey="date"
          tick={{ fontSize: 10, fill: '#6b7280' }}
          tickFormatter={(value) => {
            const date = new Date(value)
            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
          }}
          interval={Math.floor(data.length / 7)}
        />
        <YAxis tick={{ fontSize: 10, fill: '#6b7280' }} />
        <Tooltip
          contentStyle={{
            backgroundColor: '#1f2937',
            border: '1px solid #374151',
            borderRadius: '8px',
          }}
          labelStyle={{ color: '#9ca3af' }}
          formatter={(value: number) => [formatDuration(value), 'Time']}
          labelFormatter={(label) => new Date(label).toLocaleDateString()}
        />
        {showArea && (
          <defs>
            <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.3} />
              <stop offset="95%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
        )}
        <Line
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={2}
          dot={data.length < 20}
          activeDot={{ r: 4, fill: color }}
          fill={showArea ? 'url(#colorValue)' : undefined}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
