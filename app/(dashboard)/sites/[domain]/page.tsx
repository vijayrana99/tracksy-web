'use client'

import { useEffect, useState, useMemo, useCallback } from 'react'
import { formatDuration } from '@/lib/utils/time'
const SITE_CATEGORIES_ENABLED = process.env.NEXT_PUBLIC_FEATURE_SITE_CATEGORIES !== 'false'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'

interface LifetimeStats {
  totalSeconds: number
  totalVisits: number
  firstSeen: string
  lastSeen: string
}

interface DailyData {
  date: string
  totalSeconds: number
  totalVisits: number
}

interface IntervalData {
  startedAt: string
  endedAt: string
}

interface DomainStats {
  domain: string
  lifetime: LifetimeStats
  category: string | null
  daily: DailyData[]
  intervals: IntervalData[]
}

const AVAILABLE_CATEGORIES = [
  'Social',
  'News',
  'Entertainment',
  'Shopping',
  'Productivity',
  'Development',
  'Finance',
  'Health',
  'Education',
  'Other',
]

function DateSelector({
  dates,
  selected,
  onSelect,
}: {
  dates: string[]
  selected: string
  onSelect: (d: string) => void
}) {
  return (
    <div className="flex gap-1 overflow-x-auto pb-2">
      {dates.map((date) => (
        <button
          key={date}
          onClick={() => onSelect(date)}
          className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${date === selected
              ? 'bg-blue-600 text-white'
              : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
            }`}
        >
          {new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
        </button>
      ))}
    </div>
  )
}

function DailyChart({ data }: { data: DailyData[] }) {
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

function SessionIntervals({
  intervals,
  date,
}: {
  intervals: IntervalData[]
  date: string
}) {
  const dayIntervals = useMemo(() => {
    return intervals.filter((i) => i.startedAt.startsWith(date))
  }, [intervals, date])

  if (dayIntervals.length === 0) {
    return (
      <div className="text-sm text-gray-500 py-4 text-center">
        No sessions for this date
      </div>
    )
  }

  const formatTime = (iso: string) => {
    return new Date(iso).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getDuration = (start: string, end: string) => {
    const diff = (new Date(end).getTime() - new Date(start).getTime()) / 1000
    return formatDuration(Math.floor(diff))
  }

  return (
    <div className="space-y-2 max-h-64 overflow-y-auto">
      {dayIntervals.map((interval, idx) => (
        <div
          key={idx}
          className="flex items-center justify-between rounded-lg bg-gray-800/50 px-3 py-2"
        >
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-400">
              {formatTime(interval.startedAt)} - {formatTime(interval.endedAt)}
            </span>
          </div>
          <span className="text-sm font-medium text-gray-200">
            {getDuration(interval.startedAt, interval.endedAt)}
          </span>
        </div>
      ))}
    </div>
  )
}

function DailyBreakdownTable({ data }: { data: DailyData[] }) {
  const sortedData = useMemo(() => {
    return [...data].sort((a, b) => b.date.localeCompare(a.date))
  }, [data])

  const totalTime = sortedData.reduce((acc, d) => acc + d.totalSeconds, 0)

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-800 text-left text-xs text-gray-500">
            <th className="pb-2 font-medium">Date</th>
            <th className="pb-2 font-medium">Time</th>
            <th className="pb-2 font-medium">Visits</th>
            <th className="pb-2 font-medium">Avg Session</th>
          </tr>
        </thead>
        <tbody>
          {sortedData.map((day) => {
            const avgSession = day.totalVisits > 0 ? Math.round(day.totalSeconds / day.totalVisits) : 0
            const percent = totalTime > 0 ? Math.round((day.totalSeconds / totalTime) * 100) : 0
            return (
              <tr key={day.date} className="border-b border-gray-800/50">
                <td className="py-2 text-sm text-gray-200">
                  {new Date(day.date).toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                  })}
                </td>
                <td className="py-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-400">{formatDuration(day.totalSeconds)}</span>
                    <div className="h-1.5 w-12 overflow-hidden rounded-full bg-gray-800">
                      <div
                        className="h-full rounded-full bg-blue-500"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                </td>
                <td className="py-2 text-sm text-gray-400">{day.totalVisits}</td>
                <td className="py-2 text-sm text-gray-400">{formatDuration(avgSession)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export default function DomainPage({
  params,
}: {
  params: Promise<{ domain: string }>
}) {
  const [resolvedParams, setResolvedParams] = useState<{ domain: string }>({ domain: '' })
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<DomainStats | null>(null)
  const [selectedDate, setSelectedDate] = useState<string>('')
  const [categoryInput, setCategoryInput] = useState('')
  const [categorySaving, setCategorySaving] = useState(false)

  useEffect(() => {
    params.then(setResolvedParams)
  }, [params])

  const fetchDomainStats = useCallback(async (domain: string) => {
    if (!domain) return
    setLoading(true)
    try {
      const res = await fetch(`/api/stats/domain/${encodeURIComponent(domain)}`)
      const json = await res.json()
      setData(json)
      if (json.daily && json.daily.length > 0) {
        setSelectedDate(json.daily[json.daily.length - 1].date)
      }
      if (json.category) {
        setCategoryInput(json.category)
      }
    } catch (err) {
      console.error('Failed to fetch domain stats:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDomainStats(resolvedParams.domain)
  }, [resolvedParams.domain, fetchDomainStats])

  const handleCategorySave = async () => {
    if (!data) return
    setCategorySaving(true)
    try {
      const res = await fetch(`/api/categories/${encodeURIComponent(data.domain)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: categoryInput }),
      })
      if (res.ok) {
        setData((prev) => (prev ? { ...prev, category: categoryInput } : null))
      }
    } catch (err) {
      console.error('Failed to save category:', err)
    } finally {
      setCategorySaving(false)
    }
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Loading...</div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Domain not found</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <img
          src={`https://www.google.com/s2/favicons?domain=${data.domain}&sz=32`}
          alt=""
          className="h-8 w-8 rounded"
          onError={(e) => {
            (e.target as HTMLImageElement).src =
              'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect fill="%23434" width="16" height="16"/></svg>'
          }}
        />
        <h1 className="text-2xl font-bold text-gray-100">{data.domain}</h1>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-4">
          <p className="text-xs text-gray-500">Total Time</p>
          <p className="mt-1 text-xl font-semibold text-gray-100">
            {formatDuration(data.lifetime.totalSeconds)}
          </p>
        </div>
        <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-4">
          <p className="text-xs text-gray-500">Total Visits</p>
          <p className="mt-1 text-xl font-semibold text-gray-100">
            {data.lifetime.totalVisits}
          </p>
        </div>
        <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-4">
          <p className="text-xs text-gray-500">First Seen</p>
          <p className="mt-1 text-sm font-medium text-gray-100">
            {formatDate(data.lifetime.firstSeen)}
          </p>
        </div>
        <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-4">
          <p className="text-xs text-gray-500">Last Seen</p>
          <p className="mt-1 text-sm font-medium text-gray-100">
            {formatDate(data.lifetime.lastSeen)}
          </p>
        </div>
      </div>

      {SITE_CATEGORIES_ENABLED && (
        <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-sm font-medium text-gray-200">Category</h3>
            <div className="flex gap-2">
              <select
                value={categoryInput}
                onChange={(e) => setCategoryInput(e.target.value)}
                className="rounded-lg border border-gray-700 bg-gray-900 px-3 py-1.5 text-sm text-gray-200 focus:border-blue-500 focus:outline-none"
              >
                <option value="">Select category</option>
                {AVAILABLE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <button
                onClick={handleCategorySave}
                disabled={categorySaving || categoryInput === data.category}
                className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
              >
                {categorySaving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-4">
        <h3 className="mb-4 text-sm font-medium text-gray-200">Daily Time</h3>
        <DailyChart data={data.daily} />
      </div>

      {data.daily.length > 0 && (
        <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-4">
          <h3 className="mb-4 text-sm font-medium text-gray-200">Sessions</h3>
          <DateSelector
            dates={data.daily.map((d) => d.date)}
            selected={selectedDate}
            onSelect={setSelectedDate}
          />
          <div className="mt-4">
            <SessionIntervals intervals={data.intervals} date={selectedDate} />
          </div>
        </div>
      )}

      <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-4">
        <h3 className="mb-4 text-sm font-medium text-gray-200">Daily Breakdown</h3>
        <DailyBreakdownTable data={data.daily} />
      </div>
    </div>
  )
}
