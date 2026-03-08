'use client'

import { useEffect, useState, useMemo, useRef } from 'react'
import { formatDuration } from '@/lib/utils/time'
import { getCategoryForDomain } from '@/lib/utils/categories'
import { getDateRange, getDefaultDateRange, parseRangeValue } from '@/lib/utils/date-range'

function getTrendLabel(rangeValue: string): string {
  const parsed = parseRangeValue(rangeValue)
  const value = parsed.value || '1d'
  const labels: Record<string, string> = {
    '1d': '7-Day Trend',
    '7d': '7-Day Trend',
    '15d': '15-Day Trend',
    '30d': 'Monthly Trend',
  }
  return labels[value] || 'Trend'
}

function aggregateToWeekly(data: Array<{ date: string; focusSeconds: number; totalSeconds: number }>) {
  const weeklyMap = new Map<string, { focusSeconds: number; totalSeconds: number; days: number }>()
  
  data.forEach(item => {
    const date = new Date(item.date)
    const weekStart = new Date(date)
    weekStart.setDate(date.getDate() - date.getDay())
    const weekKey = weekStart.toISOString().split('T')[0]
    
    if (!weeklyMap.has(weekKey)) {
      weeklyMap.set(weekKey, { focusSeconds: 0, totalSeconds: 0, days: 0 })
    }
    const week = weeklyMap.get(weekKey)!
    week.focusSeconds += item.focusSeconds
    week.totalSeconds += item.totalSeconds
    week.days += 1
  })
  
  return Array.from(weeklyMap.entries()).map(([weekStart, stats]) => ({
    day: `Week of ${new Date(weekStart).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`,
    hours: Math.round((stats.focusSeconds / 3600) * 10) / 10,
    score: Math.round((stats.focusSeconds / (stats.totalSeconds || 1)) * 100),
  }))
}
import {
  Shield, Target, X, TrendingUp, TrendingDown, MoreHorizontal, RefreshCw,
  Lightbulb, Droplets, Brain, Zap, Calendar, CheckCircle2, Play, RotateCcw, Pause,
} from 'lucide-react'
import Link from 'next/link'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
  LineChart,
  Line,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts'

// ─── StatCard ──────────────────────────────────────────────────────────────────

interface StatCardProps {
  label: string
  value: string
  subValue?: string
  trend?: 'up' | 'down' | 'neutral'
  accent?: string
}

function StatCard({ label, value, subValue, trend, accent }: StatCardProps) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-gray-800 bg-gray-900/60 p-5 backdrop-blur-sm">
      {accent && (
        <div className="absolute inset-x-0 top-0 h-0.5 rounded-t-xl" style={{ background: accent }} />
      )}
      <p className="text-xs font-medium uppercase tracking-wider text-gray-500">{label}</p>
      <p className="mt-3 text-3xl font-bold tracking-tight text-gray-100">{value}</p>
      {subValue && (
        <div className="mt-2 flex items-center gap-1.5">
          {trend === 'up' && <TrendingUp className="h-3.5 w-3.5 text-green-400" />}
          {trend === 'down' && <TrendingDown className="h-3.5 w-3.5 text-red-400" />}
          <p className={`text-xs font-medium ${trend === 'up' ? 'text-green-400' : trend === 'down' ? 'text-red-400' : 'text-gray-400'
            }`}>
            {subValue}
          </p>
        </div>
      )}
    </div>
  )
}

// ─── TopSitesList ───────────────────────────────────────────────────────────────

function TopSitesList({ sites }: { sites: Array<{ domain: string; totalSeconds: number; totalVisits: number }> }) {
  const maxTime = Math.max(...sites.map((s) => s.totalSeconds), 1)
  const colors = ['#6366f1', '#8b5cf6', '#a78bfa', '#7c3aed', '#4f46e5']

  return (
    <div className="space-y-4">
      {sites.slice(0, 5).map((site, i) => (
        <div key={site.domain} className="flex items-center gap-3">
          <img
            src={`https://www.google.com/s2/favicons?domain=${site.domain}&sz=32`}
            alt=""
            className="h-6 w-6 rounded-md"
            onError={(e) => {
              ; (e.target as HTMLImageElement).src =
                'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect fill="%23374151" width="16" height="16" rx="3"/></svg>'
            }}
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1.5">
              <p className="truncate text-sm font-medium text-gray-200">{site.domain}</p>
              <p className="ml-2 shrink-0 text-xs font-medium text-gray-400">
                {formatDuration(site.totalSeconds)}
              </p>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-gray-800">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${(site.totalSeconds / maxTime) * 100}%`, background: colors[i % colors.length] }}
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── HourlyChart ────────────────────────────────────────────────────────────────

function HourlyChart({ data }: { data: Array<{ hour: number; totalSeconds: number }> }) {
  const chartData = Array.from({ length: 24 }, (_, i) => {
    const hourData = data.find((d) => d.hour === i)
    return { hour: i, time: hourData?.totalSeconds || 0 }
  })

  const peak = Math.max(...chartData.map((d) => d.time))
  const peakHour = chartData.find((d) => d.time === peak)

  return (
    <div>
      {peakHour && peak > 0 && (
        <p className="mb-3 text-[10px] uppercase tracking-wider text-gray-400">Peak activity at {peakHour.hour % 12 || 12}{peakHour.hour >= 12 ? 'PM' : 'AM'}</p>
      )}
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
          <XAxis
            dataKey="hour"
            tick={{ fontSize: 9, fill: '#94a3b8' }}
            tickFormatter={(v) => {
              if (v % 2 !== 0) return '' // Show 2h labels
              const h = v % 12 || 12
              const ampm = v >= 12 ? 'PM' : 'AM'
              return `${h}${ampm}`
            }}
            axisLine={{ stroke: '#334155', strokeWidth: 1 }}
            tickLine={false}
          />
          <YAxis hide />
          <Tooltip
            cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }}
            contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', fontSize: '11px' }}
            itemStyle={{ color: '#f1f5f9' }}
            labelStyle={{ color: '#94a3b8', marginBottom: '4px' }}
            formatter={(value: number) => [formatDuration(value), 'Time']}
            labelFormatter={(label) => {
              const h = label % 12 || 12
              const ampm = label >= 12 ? 'PM' : 'AM'
              return `${h}:00 ${ampm}`
            }}
          />
          <Bar dataKey="time" radius={[3, 3, 0, 0]} maxBarSize={16}>
            {chartData.map((entry, index) => (
              <Cell
                key={index}
                fill={entry.time === peak && peak > 0
                  ? '#818cf8'
                  : entry.time > 0
                    ? '#6366f1'
                    : '#1e293b' // Lighter gray for empty bars
                }
                fillOpacity={entry.time > 0 ? 1 : 0.5}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

// ─── CategoryDonut ──────────────────────────────────────────────────────────────


function CategoryDonut({ data }: { data: Array<{ name: string; value: number; color: string }> }) {
  const [active, setActive] = useState<string | null>(null)

  if (!data.length) {
    return <div className="flex h-40 items-center justify-center text-sm text-gray-500">No data available</div>
  }

  return (
    <div className="flex items-center gap-4">
      <ResponsiveContainer width={160} height={160}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={50}
            outerRadius={72}
            paddingAngle={3}
            dataKey="value"
            onMouseEnter={(_, i) => setActive(data[i]?.name ?? null)}
            onMouseLeave={() => setActive(null)}
          >
            {data.map((entry, idx) => (
              <Cell
                key={idx}
                fill={entry.color}
                opacity={active === null || active === entry.name ? 1 : 0.4}
                stroke="transparent"
              />
            ))}
          </Pie>
          <Tooltip
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const data = payload[0].payload;
                return (
                  <div className="rounded-lg border border-slate-700 bg-[#0f172a] p-2 text-[11px] shadow-xl">
                    <p className="mb-1 font-bold tracking-wider text-slate-400 uppercase">{data.name}</p>
                    <p className="text-slate-100">
                      <span className="text-slate-500">Time Spent: </span>
                      {formatDuration(data.value)}
                    </p>
                  </div>
                );
              }
              return null;
            }}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="flex-1 space-y-2">
        {data.map((item) => (
          <div key={item.name} className="flex items-center gap-2">
            <div className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: item.color }} />
            <span className="text-xs text-gray-400">{item.name}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── ProductivityTrendChart ─────────────────────────────────────────────────────

function ProductivityTrendChart({ data }: { data: Array<{ day: string; score: number }> }) {
  return (
    <ResponsiveContainer width="100%" height={180}>
      <LineChart data={data} margin={{ top: 4, right: 8, left: -28, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
        <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#6b7280' }} axisLine={false} tickLine={false} />
        <YAxis domain={[40, 100]} tick={{ fontSize: 10, fill: '#6b7280' }} axisLine={false} tickLine={false} />
        <Tooltip
          contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', fontSize: '11px' }}
          itemStyle={{ color: '#f8fafc' }}
          labelStyle={{ color: '#94a3b8', marginBottom: '4px' }}
          formatter={(v: number) => [`${v}%`, 'Score']}
        />
        <Line
          type="monotone"
          dataKey="score"
          stroke="#34d399"
          strokeWidth={2.5}
          dot={{ r: 4, fill: '#34d399', strokeWidth: 0 }}
          activeDot={{ r: 6, fill: '#34d399' }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

// ─── WeeklyFocusChart ───────────────────────────────────────────────────────────

function WeeklyFocusChart({ data }: { data: Array<{ day: string; hours: number }> }) {
  return (
    <ResponsiveContainer width="100%" height={160}>
      <AreaChart data={data} margin={{ top: 4, right: 8, left: -28, bottom: 0 }}>
        <defs>
          <linearGradient id="focusGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
            <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
        <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#6b7280' }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 10, fill: '#6b7280' }} axisLine={false} tickLine={false} />
        <Tooltip
          contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', fontSize: '11px' }}
          itemStyle={{ color: '#f8fafc' }}
          labelStyle={{ color: '#94a3b8', marginBottom: '4px' }}
          formatter={(v: number) => [`${v}h`, 'Focus Hours']}
        />
        <Area
          type="monotone"
          dataKey="hours"
          stroke="#6366f1"
          strokeWidth={2.5}
          fill="url(#focusGrad)"
          dot={{ r: 3, fill: '#6366f1', strokeWidth: 0 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}

// ─── WeeklyConsistencyGrid ──────────────────────────────────────────────────────

function WeeklyConsistencyGrid({ days }: { days: Array<{ date: string; active: boolean }> }) {
  return (
    <div className="flex items-end gap-2">
      {days.map((item, i) => (
        <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
          <div
            className={`w-full rounded-md transition-all ${item.active
              ? 'h-8 bg-emerald-500/80 shadow-[0_0_8px_rgba(52,211,153,0.3)]'
              : 'h-8 bg-gray-800'
              }`}
          />
          <span className="text-[10px] text-gray-600">
            {new Date(item.date).toLocaleDateString('en-US', { weekday: 'narrow' })}
          </span>
        </div>
      ))}
    </div>
  )
}

// ─── PomodoroTimerWidget ────────────────────────────────────────────────────────

function PomodoroTimerWidget() {
  const WORK_DURATION = 25 * 60
  const [timeLeft, setTimeLeft] = useState(WORK_DURATION)
  const [isRunning, setIsRunning] = useState(false)
  const [mode] = useState<'work' | 'break'>('work')
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((t) => {
          if (t <= 1) {
            clearInterval(intervalRef.current!)
            setIsRunning(false)
            return 0
          }
          return t - 1
        })
      }, 1000)
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [isRunning])

  const minutes = Math.floor(timeLeft / 60)
  const seconds = timeLeft % 60
  const progress = ((WORK_DURATION - timeLeft) / WORK_DURATION) * 100
  const circumference = 2 * Math.PI * 54

  const reset = () => {
    setIsRunning(false)
    setTimeLeft(WORK_DURATION)
  }

  return (
    <div className="flex flex-col items-center">
      <p className="mb-4 text-xs text-gray-500 text-center">Stay focused on the task at hand.</p>
      <div className="relative flex items-center justify-center">
        <svg className="-rotate-90" width={128} height={128}>
          <circle cx={64} cy={64} r={54} fill="none" stroke="#1f2937" strokeWidth={8} />
          <circle
            cx={64} cy={64} r={54}
            fill="none"
            stroke={mode === 'work' ? '#f97316' : '#34d399'}
            strokeWidth={8}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress / 100)}
            className="transition-all duration-1000"
          />
        </svg>
        <div className="absolute flex flex-col items-center">
          <span className="text-2xl font-mono font-bold text-gray-100">
            {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
          </span>
          <span className="text-[10px] text-gray-500 uppercase tracking-wider">Minutes</span>
        </div>
      </div>
      <div className="mt-5 flex gap-3 w-full">
        <button
          onClick={() => setIsRunning(!isRunning)}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition-all ${isRunning
            ? 'bg-gray-700 text-gray-200 hover:bg-gray-600'
            : 'bg-orange-500 text-white hover:bg-orange-600 shadow-[0_0_12px_rgba(249,115,22,0.4)]'
            }`}
        >
          {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          {isRunning ? 'Pause' : 'Start Focus'}
        </button>
        <button
          onClick={reset}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-gray-700 px-3 py-2.5 text-sm text-gray-400 hover:bg-gray-800 hover:text-gray-200 transition-colors"
        >
          <RotateCcw className="h-4 w-4" />
          Reset
        </button>
      </div>
    </div>
  )
}

// ─── AISuggestionsPanel ────────────────────────────────────────────────────────

const STATIC_SUGGESTIONS = [
  {
    id: 'static-1',
    icon: <Lightbulb className="h-4 w-4" />,
    color: 'text-yellow-400',
    bg: 'bg-yellow-500/10',
    border: 'border-yellow-500/20',
    title: 'Block "Twitter" after 8 PM',
    body: 'Based on late night usage patterns.',
  },
  {
    id: 'static-2',
    icon: <Droplets className="h-4 w-4" />,
    color: 'text-cyan-400',
    bg: 'bg-cyan-500/10',
    border: 'border-cyan-500/20',
    title: 'Take a hydration break',
    body: "You've been active for 90 minutes.",
  },
]

function AISuggestionsPanel({
  apiSuggestion,
  onDismissApi,
}: {
  apiSuggestion: any
  onDismissApi: () => void
}) {
  const [dismissed, setDismissed] = useState<string[]>([])
  const staticVisible = STATIC_SUGGESTIONS.filter((s) => !dismissed.includes(s.id))

  return (
    <div className="space-y-3">
      {apiSuggestion && (
        <div className="flex items-start gap-3 rounded-lg border border-indigo-500/20 bg-indigo-500/5 p-3.5">
          <div className="mt-0.5 rounded-lg bg-indigo-500/20 p-1.5 text-indigo-400">
            <Lightbulb className="h-4 w-4" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-100">{apiSuggestion.title}</p>
            <p className="mt-0.5 text-xs text-gray-400 leading-relaxed">{apiSuggestion.body}</p>
          </div>
          <button
            onClick={onDismissApi}
            className="shrink-0 rounded-lg p-1 text-gray-600 hover:text-gray-400 transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      {staticVisible.map((s) => (
        <div key={s.id} className={`flex items-start gap-3 rounded-lg border ${s.border} ${s.bg} p-3.5`}>
          <div className={`mt-0.5 rounded-lg bg-gray-900/60 p-1.5 ${s.color}`}>{s.icon}</div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-100">{s.title}</p>
            <p className="mt-0.5 text-xs text-gray-400 leading-relaxed">{s.body}</p>
          </div>
          <button
            onClick={() => setDismissed((prev) => [...prev, s.id])}
            className="shrink-0 rounded-lg p-1 text-gray-600 hover:text-gray-400 transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
      {!apiSuggestion && staticVisible.length === 0 && (
        <p className="py-4 text-center text-sm text-gray-600">No suggestions right now.</p>
      )}
    </div>
  )
}

// ─── Static mock data ───────────────────────────────────────────────────────────



// ─── Interfaces ─────────────────────────────────────────────────────────────────

interface SummaryData {
  totalSeconds: number
  totalVisits: number
  uniqueSites: number
  dailyTotals: Array<{
    date: string;
    totalSeconds: number;
    focusSeconds: number;
    distractionSeconds: number;
    visitCount: number
  }>
  topSites: Array<{ domain: string; totalSeconds: number; totalVisits: number }>
}

interface CompareData {
  current: { totalSeconds: number; totalVisits: number }
  previous: { totalSeconds: number; totalVisits: number }
  delta: {
    totalSeconds: number
    totalSecondsPercent: number
    totalVisits: number
    totalVisitsPercent: number
  }
}

// ─── Helpers ────────────────────────────────────────────────────────────────────

// ─── Page ────────────────────────────────────────────────────────────────────────

export default function DashboardPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const [params, setParams] = useState<{ range?: string }>({})
  const [loading, setLoading] = useState(true)
  const [summary, setSummary] = useState<SummaryData | null>(null)
  const [compare, setCompare] = useState<CompareData | null>(null)
  const [pomodoroEnabled, setPomodoroEnabled] = useState(false)
  const [activeGoals, setActiveGoals] = useState<any[]>([])
  const [activeFocusBlock, setActiveFocusBlock] = useState<any>(null)
  const [pendingSuggestion, setPendingSuggestion] = useState<any>(null)
  const [hourlyActivityData, setHourlyActivityData] = useState<any[]>([])
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isRefreshingStats, setIsRefreshingStats] = useState(false)

  useEffect(() => {
    searchParams.then(setParams)
  }, [searchParams])

  const dateRange = params.range || getDefaultDateRange()

  const getCompareLabel = (range: string): string => {
    switch (range) {
      case '1d': return 'vs yesterday'
      case '7d': return 'vs previous 7 days'
      case '15d': return 'vs previous 15 days'
      case '30d': return 'vs previous 30 days'
      default: return 'vs previous period'
    }
  }

  const getRangeLabel = (range: string): string => {
    switch (range) {
      case '1d': return "Today's"
      case '7d': return 'Last 7 Days'
      case '15d': return 'Last 15 Days'
      case '30d': return 'Last 30 Days'
      default: return 'Top Sites'
    }
  }

  const refreshSummaryData = async () => {
    setIsRefreshingStats(true)
    try {
      let { from, to } = getDateRange(dateRange)
      // If 1d, fetch last 7 days for trend context
      if (dateRange === '1d') {
        const d = new Date()
        d.setUTCHours(0, 0, 0, 0)
        d.setUTCDate(d.getUTCDate() - 6)
        from = d.toISOString()
      }
      const res = await fetch(`/api/stats/summary?from=${from}&to=${to}`)
      const summaryData = await res.json()
      setSummary(summaryData)
    } catch (err) {
      console.error('Failed to refresh summary data:', err)
    } finally {
      setTimeout(() => setIsRefreshingStats(false), 600)
    }
  }

  const fetchData = async (showRefreshUi = false) => {
    if (showRefreshUi) setIsRefreshing(true)
    try {
      let { from, to, prevFrom, prevTo } = getDateRange(dateRange)

      // If 1d, fetch last 7 days for trend context
      const fetchFrom = dateRange === '1d'
        ? (() => {
          const d = new Date()
          d.setUTCHours(0, 0, 0, 0)
          d.setUTCDate(d.getUTCDate() - 6)
          return d.toISOString()
        })()
        : from

      const [summaryRes, hourlyRes, compareRes, settingsRes, goalsRes, suggestionsRes] = await Promise.all([
        fetch(`/api/stats/summary?from=${fetchFrom}&to=${to}`),
        fetch(`/api/stats/hourly?from=${from}&to=${to}`),
        fetch(`/api/stats/compare?from=${from}&to=${to}&prevFrom=${prevFrom}&prevTo=${prevTo}`),
        fetch('/api/settings'),
        fetch('/api/goals').catch(() => null),
        fetch('/api/ai/suggestions?status=pending&limit=1').catch(() => null),
      ])
      const summaryData = await summaryRes.json()
      const hourlyDataJson = await hourlyRes.json()
      const compareData = await compareRes.json()
      const settingsData = await settingsRes.json()
      setSummary(summaryData)
      setHourlyActivityData(hourlyDataJson.hourlyActivity || [])
      setCompare(compareData)
      setPomodoroEnabled(settingsData.pomodoro?.isEnabled || false)
      setActiveFocusBlock(settingsData.activeFocusBlock || null)
      if (goalsRes?.ok) {
        const goalsData = await goalsRes.json()
        setActiveGoals(goalsData.goals?.slice(0, 4) || [])
      }
      if (suggestionsRes?.ok) {
        const suggestionsData = await suggestionsRes.json()
        setPendingSuggestion(suggestionsData.suggestions?.[0] || null)
      }
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err)
    } finally {
      setLoading(false)
      if (showRefreshUi) {
        // Minimal delay for visual feedback if refresh was fast
        setTimeout(() => setIsRefreshing(false), 600)
      }
    }
  }

  useEffect(() => {
    setLoading(true)
    fetchData()
  }, [dateRange])

  const hourlyData = useMemo(() => {
    return hourlyActivityData
  }, [hourlyActivityData])

  const categoryData = useMemo(() => {
    if (!summary?.topSites?.length) return []
    const categories: Record<string, number> = {}
      ; (summary.topSites || []).forEach((site) => {
        const cat = getCategoryForDomain(site.domain)
        categories[cat] = (categories[cat] || 0) + site.totalSeconds
      })
    return Object.entries(categories)
      .filter(([, v]) => v > 0)
      .map(([name, value]) => ({ name, value, color: CATEGORY_COLORS[name] || '#374151' }))
  }, [summary])

  const timeChange = compare?.delta?.totalSeconds
  const timeChangePercent = compare?.delta?.totalSecondsPercent

  const productivityTrendData = useMemo(() => {
    if (!summary?.dailyTotals?.length) return []
    const data = summary.dailyTotals.map(d => ({
      date: d.date,
      focusSeconds: d.focusSeconds,
      totalSeconds: d.totalSeconds
    }))
    if (dateRange === '30d') {
      return aggregateToWeekly(data)
    }
    return data.map(d => {
      const total = d.totalSeconds || 1
      const score = Math.round((d.focusSeconds / total) * 100)
      return {
        day: new Date(d.date).toLocaleDateString('en-US', { weekday: 'short' }),
        score: Math.max(0, Math.min(100, score))
      }
    })
  }, [summary, dateRange])

  const weeklyFocusData = useMemo(() => {
    if (!summary?.dailyTotals?.length) return []
    const data = summary.dailyTotals.map(d => ({
      date: d.date,
      focusSeconds: d.focusSeconds,
      totalSeconds: d.totalSeconds
    }))
    if (dateRange === '30d') {
      return aggregateToWeekly(data)
    }
    return data.map(d => ({
      day: new Date(d.date).toLocaleDateString('en-US', { weekday: 'short' }),
      hours: Math.round((d.focusSeconds / 3600) * 10) / 10
    }))
  }, [summary, dateRange])

  const consistencyData = useMemo(() => {
    if (!summary?.dailyTotals?.length) return []
    // Use last 7 days of dailyTotals
    return summary.dailyTotals.slice(-7).map(d => ({
      date: d.date,
      active: d.totalSeconds > 60 // Active if more than 1 minute
    }))
  }, [summary])

  const activeDaysCount = useMemo(() => {
    return consistencyData.filter(d => d.active).length
  }, [consistencyData])

  const goalRate = useMemo(() => {
    if (!activeGoals.length) return null
    const completed = activeGoals.filter((g) => {
      const pct = g.currentSeconds && g.targetSeconds ? (g.currentSeconds / g.targetSeconds) * 100 : 0
      return pct >= 100
    }).length
    return Math.round((completed / activeGoals.length) * 100)
  }, [activeGoals])

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 rounded-xl bg-gray-900/60 border border-gray-800" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3 h-64 rounded-xl bg-gray-900/60 border border-gray-800" />
          <div className="lg:col-span-2 h-64 rounded-xl bg-gray-900/60 border border-gray-800" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">

      {/* Active Focus Block Banner */}
      {activeFocusBlock && (
        <div className="flex items-center justify-between rounded-xl border border-indigo-500/40 bg-indigo-500/10 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-indigo-500 p-2 text-white animate-pulse">
              <Shield className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-100">
                {activeFocusBlock.label || 'Focus Session'} — in progress
              </p>
              {activeFocusBlock.intentText && (
                <p className="text-xs text-indigo-300">Working on: &ldquo;{activeFocusBlock.intentText}&rdquo;</p>
              )}
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-indigo-300">Ends in</p>
            <p className="text-lg font-mono font-bold text-gray-100">
              {Math.max(0, Math.floor((new Date(activeFocusBlock.scheduledEnd).getTime() - Date.now()) / 60000))}m
            </p>
          </div>
        </div>
      )}

      {/* ── Row 1: Stat Cards ──────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Screen Time"
          value={formatDuration(summary?.totalSeconds || 0)}
          subValue={timeChangePercent !== undefined ? `${Math.abs(Math.round(timeChangePercent))}% ${getCompareLabel(dateRange)}` : undefined}
          trend={(timeChange ?? 0) >= 0 ? 'up' : 'down'}
          accent="linear-gradient(90deg,#6366f1,#8b5cf6)"
        />
        <StatCard
          label="Sites Visited"
          value={String(summary?.uniqueSites || 0)}
          subValue={compare?.delta?.totalVisits !== undefined ? `${compare.delta.totalVisits >= 0 ? '+' : ''}${compare.delta.totalVisits} ${getCompareLabel(dateRange)}` : undefined}
          trend={compare?.delta?.totalVisits !== undefined ? (compare.delta.totalVisits >= 0 ? 'up' : 'down') : 'neutral'}
          accent="linear-gradient(90deg,#0ea5e9,#38bdf8)"
        />
        <StatCard
          label="Pomodoro Sessions"
          value={pomodoroEnabled ? '3/5' : '—'}
          subValue={pomodoroEnabled ? '+1 vs average' : 'Enable in Settings'}
          trend={pomodoroEnabled ? 'up' : 'neutral'}
          accent="linear-gradient(90deg,#f59e0b,#fbbf24)"
        />
        <StatCard
          label="Goal Rate"
          value={goalRate !== null ? `${goalRate}%` : '—'}
          subValue={goalRate !== null ? (goalRate >= 100 ? 'All goals met!' : `${activeGoals.length} active goals`) : 'No active goals'}
          trend={goalRate !== null && goalRate >= 50 ? 'up' : 'neutral'}
          accent="linear-gradient(90deg,#34d399,#10b981)"
        />
      </div>

      {/* ── Row 2: Hourly Activity + Today's Top Sites ─────────────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-5 lg:col-span-3 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-100">Hourly Activity</h3>
            <Link href="/analytics" className="text-xs font-medium text-indigo-400 hover:text-indigo-300 transition-colors">
              View Report →
            </Link>
          </div>
          <HourlyChart data={hourlyData} />
        </div>
        <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-5 lg:col-span-2 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-100">{getRangeLabel(dateRange)} Top Sites</h3>
            <button className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-800 hover:text-gray-300 transition-colors">
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </div>
          {summary?.topSites?.length ? (
            <TopSitesList sites={summary.topSites} />
          ) : (
            <p className="py-8 text-center text-sm text-gray-500">No browsing data yet</p>
          )}
        </div>
      </div>

      {/* ── Row 3: Category Breakdown + Productivity Trend ─────────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-5 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-100">Category Breakdown</h3>
            <button
              onClick={refreshSummaryData}
              disabled={isRefreshingStats}
              className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-800 hover:text-gray-300 transition-colors disabled:opacity-50"
              title="Refresh category breakdown"
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshingStats ? 'animate-spin' : ''}`} />
            </button>
          </div>
          <CategoryDonut
            data={categoryData.length ? categoryData : [
              { name: 'Work', value: 3600 * 2, color: '#6366f1' },
              { name: 'Entertainment', value: 3600 * 1, color: '#8b5cf6' },
              { name: 'Social', value: 3600 * 0.5, color: '#a78bfa' },
              { name: 'Education', value: 3600 * 0.5, color: '#34d399' },
            ]}
          />
        </div>
        <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-5 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-100">Productivity Trend</h3>
            <span className="flex items-center gap-1.5 text-xs text-gray-500">
              <span className="h-2 w-2 rounded-full bg-green-400" />
              {getTrendLabel(dateRange)}
            </span>
          </div>
          <ProductivityTrendChart data={productivityTrendData} />
        </div>
      </div>

      {/* ── Row 4: Weekly Focus Trend + Goals Progress ─────────────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-5 lg:col-span-3 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-100">Weekly Focus Trend</h3>
            <span className="flex items-center gap-1.5 text-xs text-gray-500">
              <span className="h-2 w-2 rounded-full bg-indigo-400" />
              {dateRange === '30d' ? 'Weekly Avg' : 'Focus Hours'}
            </span>
          </div>
          <WeeklyFocusChart data={weeklyFocusData} />
        </div>
        <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-5 lg:col-span-2 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-indigo-400" />
              <h3 className="text-sm font-semibold text-gray-100">Goals Progress</h3>
            </div>
            <button className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-800 hover:text-gray-300 transition-colors">
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </div>
          {activeGoals.length > 0 ? (
            <div className="space-y-4">
              {activeGoals.map((goal) => {
                const pct = goal.currentSeconds && goal.targetSeconds
                  ? Math.min(100, Math.round((goal.currentSeconds / goal.targetSeconds) * 100))
                  : 0
                const isLimit = goal.goalType?.includes('limit')
                const barColor = isLimit ? (pct > 90 ? '#ef4444' : '#6366f1') : (pct >= 100 ? '#34d399' : '#6366f1')
                return (
                  <div key={goal.id}>
                    <div className="flex items-center justify-between mb-1.5">
                      <p className="text-xs font-medium text-gray-300 truncate max-w-[65%]">
                        {goal.label || goal.domain || goal.goalType}
                      </p>
                      <span className="text-xs font-medium text-gray-400">
                        {formatDuration(goal.currentSeconds || 0)} / {formatDuration(goal.targetSeconds || 0)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-gray-800 overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: barColor }} />
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <Target className="h-8 w-8 text-gray-700 mb-2" />
              <p className="text-sm text-gray-500">No active goals</p>
              <Link href="/goals" className="mt-2 text-xs font-medium text-indigo-400 hover:text-indigo-300 transition-colors">
                Create your first goal →
              </Link>
            </div>
          )}
          {activeGoals.length > 0 && (
            <Link href="/goals" className="mt-4 block text-center text-xs font-medium text-indigo-400 hover:text-indigo-300 transition-colors">
              View all goals →
            </Link>
          )}
        </div>
      </div>

      {/* ── Row 5: AI Insight + Next Focus Block + Weekly Consistency ───── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* AI Insight */}
        <div className="rounded-xl border border-violet-500/30 bg-gradient-to-br from-violet-500/10 to-indigo-500/5 p-5 backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-4">
            <div className="rounded-lg bg-violet-500/20 p-1.5">
              <Brain className="h-4 w-4 text-violet-400" />
            </div>
            <h3 className="text-sm font-semibold text-gray-100">AI Insight</h3>
          </div>
          <p className="text-xs text-gray-400 leading-relaxed mb-3">Based on your browsing patterns this week:</p>
          <div className="rounded-lg bg-gray-900/60 border border-gray-800 px-4 py-3">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-yellow-400 shrink-0" />
              <p className="text-sm font-medium text-gray-100">Your peak focus is 9–11 AM</p>
            </div>
            <p className="mt-1 text-xs text-gray-500 pl-6">Schedule your deepest work in this window for best results.</p>
          </div>
          <Link href="/ai" className="mt-4 block text-xs font-medium text-violet-400 hover:text-violet-300 transition-colors">
            View all insights →
          </Link>
        </div>

        {/* Next Focus Block */}
        <div className="rounded-xl border border-blue-500/30 bg-gradient-to-br from-blue-500/10 to-cyan-500/5 p-5 backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-4">
            <div className="rounded-lg bg-blue-500/20 p-1.5">
              <Calendar className="h-4 w-4 text-blue-400" />
            </div>
            <h3 className="text-sm font-semibold text-gray-100">Next Focus Block</h3>
          </div>
          {activeFocusBlock ? (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="h-2 w-2 rounded-full bg-green-400 animate-pulse" />
                <p className="text-xs text-green-400 font-medium">In Progress</p>
              </div>
              <p className="text-sm font-semibold text-gray-100">{activeFocusBlock.label || 'Focus Session'}</p>
              {activeFocusBlock.intentText && (
                <p className="mt-1 text-xs text-gray-400">{activeFocusBlock.intentText}</p>
              )}
            </div>
          ) : (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="h-2 w-2 rounded-full bg-blue-400" />
                <p className="text-xs text-blue-400 font-medium">Scheduled for Today</p>
              </div>
              <p className="text-sm font-semibold text-gray-100">Deep Work Session</p>
              <p className="mt-1 text-xs text-gray-400">2:00 PM – 4:00 PM · 2 hours</p>
              <div className="mt-3 flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-gray-500" />
                <span className="text-xs text-gray-500">Distraction blocking enabled</span>
              </div>
            </div>
          )}
          <Link href="/focus" className="mt-4 block text-xs font-medium text-blue-400 hover:text-blue-300 transition-colors">
            Manage focus blocks →
          </Link>
        </div>

        {/* Weekly Consistency */}
        <div className="rounded-xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 to-teal-500/5 p-5 backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-4">
            <div className="rounded-lg bg-emerald-500/20 p-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            </div>
            <h3 className="text-sm font-semibold text-gray-100">Weekly Consistency</h3>
          </div>
          <WeeklyConsistencyGrid days={consistencyData} />
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-gray-500">Last 7 days</span>
            <span className="text-xs font-semibold text-emerald-400">{activeDaysCount} / 7 days active</span>
          </div>
        </div>
      </div>

      {/* ── Row 6: Pomodoro Timer + AI Suggestions ──────────────────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Pomodoro Timer */}
        <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-5 lg:col-span-2 backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-5">
            <div className="rounded-lg bg-orange-500/20 p-1.5">
              <Zap className="h-4 w-4 text-orange-400" />
            </div>
            <h3 className="text-sm font-semibold text-gray-100">Pomodoro Timer</h3>
          </div>
          <PomodoroTimerWidget />
        </div>

        {/* AI Suggestions */}
        <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-5 lg:col-span-3 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-indigo-500/20 p-1.5">
                <Lightbulb className="h-4 w-4 text-indigo-400" />
              </div>
              <h3 className="text-sm font-semibold text-gray-100">AI Suggestions</h3>
            </div>
            <Link href="/ai" className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors">
              View all
            </Link>
          </div>
          <AISuggestionsPanel
            apiSuggestion={pendingSuggestion}
            onDismissApi={async () => {
              if (!pendingSuggestion) return
              await fetch(`/api/ai/suggestions/${pendingSuggestion.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'dismiss' }),
              })
              setPendingSuggestion(null)
            }}
          />
        </div>
      </div>
    </div>
  )
}

// ────────────────────────────────────────────────────────────────────────────────
// ─── Constants & Mock Data ──────────────────────────────────────────────────────
// ────────────────────────────────────────────────────────────────────────────────

const CATEGORY_COLORS: Record<string, string> = {
  Work: '#6366f1',
  Entertainment: '#ec4899',
  Social: '#8b5cf6',
  Education: '#10b981',
  News: '#f59e0b',
  Health: '#ef4444',
  Other: '#6b7280',
}
