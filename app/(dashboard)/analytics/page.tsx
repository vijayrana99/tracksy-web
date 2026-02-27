'use client'

import { useEffect, useState, useMemo } from 'react'
import { formatDuration } from '@/lib/utils/time'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'

interface HeatmapCellProps {
  value: number
  maxValue: number
  date: string
  hour: number
}

function HeatmapCell({ value, maxValue, date, hour }: HeatmapCellProps) {
  const intensity = maxValue > 0 ? value / maxValue : 0
  const bgColor = intensity > 0.8 ? 'bg-blue-600' :
                  intensity > 0.6 ? 'bg-blue-500' :
                  intensity > 0.4 ? 'bg-blue-400' :
                  intensity > 0.2 ? 'bg-blue-300' :
                  intensity > 0 ? 'bg-blue-200' : 'bg-gray-800'
  
  return (
    <div
      className={`h-3 w-3 rounded-sm ${bgColor}`}
      title={`${date} ${hour}:00 - ${formatDuration(value)}`}
    />
  )
}

function HeatmapGrid({ data }: { data: Array<{ date: string; hour: number; totalSeconds: number }> }) {
  const dates = useMemo(() => {
    const uniqueDates = [...new Set(data.map(d => d.date))].sort().slice(-14)
    return uniqueDates
  }, [data])

  const hours = Array.from({ length: 24 }, (_, i) => i)

  const maxValue = useMemo(() => {
    return Math.max(...data.map(d => d.totalSeconds), 1)
  }, [data])

  const dataMap = useMemo(() => {
    const map = new Map<string, number>()
    data.forEach(d => {
      map.set(`${d.date}-${d.hour}`, d.totalSeconds)
    })
    return map
  }, [data])

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[600px]">
        <div className="flex">
          <div className="w-8 shrink-0" />
          <div className="flex-1 flex justify-between">
            {hours.filter((_, i) => i % 3 === 0).map(hour => (
              <span key={hour} className="text-xs text-gray-500" style={{ width: '12.5%' }}>
                {hour}
              </span>
            ))}
          </div>
        </div>
        <div className="space-y-0.5">
          {dates.map(date => (
            <div key={date} className="flex items-center gap-1">
              <span className="w-8 text-xs text-gray-500 shrink-0">{date.slice(5)}</span>
              <div className="flex gap-0.5 flex-1">
                {hours.map(hour => (
                  <HeatmapCell
                    key={hour}
                    date={date}
                    hour={hour}
                    value={dataMap.get(`${date}-${hour}`) || 0}
                    maxValue={maxValue}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function DailyChart({ data }: { data: Array<{ date: string; totalSeconds: number }> }) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
        <XAxis 
          dataKey="date" 
          tick={{ fontSize: 10, fill: '#6b7280' }}
          tickFormatter={(v) => v.slice(5)}
        />
        <YAxis tick={{ fontSize: 10, fill: '#6b7280' }} />
        <Tooltip
          contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
          labelStyle={{ color: '#9ca3af' }}
          formatter={(value: number) => [formatDuration(value), 'Time']}
        />
        <Bar dataKey="totalSeconds" radius={[4, 4, 0, 0]}>
          {data.map((entry, index) => (
            <Cell key={index} fill="#3b82f6" />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

function TopSitesTable({ sites }: { sites: Array<{ domain: string; totalSeconds: number; totalVisits: number }> }) {
  const maxTime = Math.max(...sites.map(s => s.totalSeconds), 1)
  const totalTime = sites.reduce((acc, s) => acc + s.totalSeconds, 0)
  
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-800 text-left text-xs text-gray-500">
            <th className="pb-2 font-medium">Site</th>
            <th className="pb-2 font-medium">Time</th>
            <th className="pb-2 font-medium">%</th>
            <th className="pb-2 font-medium">Visits</th>
          </tr>
        </thead>
        <tbody>
          {sites.slice(0, 10).map((site) => (
            <tr key={site.domain} className="border-b border-gray-800/50">
              <td className="py-2">
                <div className="flex items-center gap-2">
                  <img
                    src={`https://www.google.com/s2/favicons?domain=${site.domain}&sz=32`}
                    alt=""
                    className="h-4 w-4 rounded"
                    onError={(e) => { (e.target as HTMLImageElement).src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect fill="%23434" width="16" height="16"/></svg>' }}
                  />
                  <span className="text-sm text-gray-200">{site.domain}</span>
                </div>
              </td>
              <td className="py-2 text-sm text-gray-400">{formatDuration(site.totalSeconds)}</td>
              <td className="py-2">
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-16 overflow-hidden rounded-full bg-gray-800">
                    <div
                      className="h-full rounded-full bg-blue-500"
                      style={{ width: `${(site.totalSeconds / maxTime) * 100}%` }}
                    />
                  </div>
                  <span className="text-xs text-gray-500">
                    {totalTime > 0 ? Math.round((site.totalSeconds / totalTime) * 100) : 0}%
                  </span>
                </div>
              </td>
              <td className="py-2 text-sm text-gray-400">{site.totalVisits}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ComparisonCard({ compare, periodLabel, prevPeriodLabel }: { 
  compare: any
  periodLabel: string
  prevPeriodLabel: string
}) {
  if (!compare) return null

  const { current, previous, delta } = compare
  const timeUp = delta.totalSeconds >= 0

  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-4">
      <h3 className="text-sm font-medium text-gray-200">Period Comparison</h3>
      <p className="text-xs text-gray-500">{periodLabel} vs {prevPeriodLabel}</p>
      
      <div className="mt-4 grid grid-cols-2 gap-4">
        <div>
          <p className="text-xs text-gray-500">This Period</p>
          <p className="text-lg font-semibold text-gray-100">{formatDuration(current.totalSeconds)}</p>
          <p className="text-xs text-gray-400">{current.totalVisits} visits</p>
        </div>
        <div>
          <p className="text-xs text-gray-500">Previous Period</p>
          <p className="text-lg font-semibold text-gray-100">{formatDuration(previous.totalSeconds)}</p>
          <p className="text-xs text-gray-400">{previous.totalVisits} visits</p>
        </div>
      </div>
      
      <div className="mt-4 rounded-lg bg-gray-800/50 p-3">
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-400">Change</span>
          <span className={`text-sm font-medium ${timeUp ? 'text-green-400' : 'text-red-400'}`}>
            {timeUp ? '↑' : '↓'} {formatDuration(Math.abs(delta.totalSeconds))} ({Math.abs(Math.round(delta.totalSecondsPercent))}%)
          </span>
        </div>
      </div>
    </div>
  )
}

function getDateRange(range: string) {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  
  let from: Date
  let to: Date = today
  let prevFrom: Date
  let prevTo: Date
  
  switch (range) {
    case '7d':
      from = new Date(today)
      from.setDate(from.getDate() - 7)
      prevFrom = new Date(from)
      prevFrom.setDate(prevFrom.getDate() - 7)
      prevTo = new Date(from)
      prevTo.setDate(prevTo.getDate() - 1)
      break
    case '30d':
      from = new Date(today)
      from.setDate(from.getDate() - 30)
      prevFrom = new Date(from)
      prevFrom.setDate(prevFrom.getDate() - 30)
      prevTo = new Date(from)
      prevTo.setDate(prevTo.getDate() - 1)
      break
    case '90d':
      from = new Date(today)
      from.setDate(from.getDate() - 90)
      prevFrom = new Date(from)
      prevFrom.setDate(prevFrom.getDate() - 90)
      prevTo = new Date(from)
      prevTo.setDate(prevTo.getDate() - 1)
      break
    default:
      from = new Date(today)
      from.setDate(from.getDate() - 7)
      prevFrom = new Date(from)
      prevFrom.setDate(prevFrom.getDate() - 7)
      prevTo = new Date(from)
      prevTo.setDate(prevTo.getDate() - 1)
  }
  
  return {
    from: from.toISOString().split('T')[0],
    to: to.toISOString().split('T')[0],
    prevFrom: prevFrom.toISOString().split('T')[0],
    prevTo: prevTo.toISOString().split('T')[0],
  }
}

export default function AnalyticsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const [params, setParams] = useState<{ range?: string }>({})
  const [loading, setLoading] = useState(true)
  const [summary, setSummary] = useState<any>(null)
  const [heatmap, setHeatmap] = useState<any>(null)
  const [compare, setCompare] = useState<any>(null)

  useEffect(() => {
    searchParams.then(setParams)
  }, [searchParams])

  useEffect(() => {
    async function fetchData() {
      setLoading(true)
      try {
        const range = params.range || '7d'
        const { from, to, prevFrom, prevTo } = getDateRange(range)
        
        const [summaryRes, heatmapRes, compareRes] = await Promise.all([
          fetch(`/api/stats/summary?from=${from}&to=${to}`),
          fetch(`/api/stats/heatmap?from=${from}&to=${to}`),
          fetch(`/api/stats/compare?from=${from}&to=${to}&prevFrom=${prevFrom}&prevTo=${prevTo}`),
        ])
        
        setSummary(await summaryRes.json())
        setHeatmap(await heatmapRes.json())
        setCompare(await compareRes.json())
      } catch (err) {
        console.error('Failed to fetch analytics data:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [params.range])

  const periodLabel = params.range === '7d' ? 'Last 7 days' :
                      params.range === '30d' ? 'Last 30 days' :
                      params.range === '90d' ? 'Last 90 days' : 'Last 7 days'
  const prevPeriodLabel = params.range === '7d' ? 'Previous 7 days' :
                          params.range === '30d' ? 'Previous 30 days' :
                          params.range === '90d' ? 'Previous 90 days' : 'Previous 7 days'

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Loading...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-4">
        <h3 className="mb-4 text-sm font-medium text-gray-200">Daily Time</h3>
        <DailyChart data={summary?.dailyTotals || []} />
      </div>

      <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-4">
        <h3 className="mb-4 text-sm font-medium text-gray-200">Activity Heatmap</h3>
        <HeatmapGrid data={heatmap?.rows || []} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-4 lg:col-span-2">
          <h3 className="mb-4 text-sm font-medium text-gray-200">Top Sites</h3>
          <TopSitesTable sites={summary?.topSites || []} />
        </div>

        <div className="lg:col-span-1">
          <ComparisonCard compare={compare} periodLabel={periodLabel} prevPeriodLabel={prevPeriodLabel} />
        </div>
      </div>
    </div>
  )
}
