'use client'

import { useEffect, useState, useMemo, useCallback } from 'react'
import { formatDuration } from '@/lib/utils/time'
import { Shield, Target, X } from 'lucide-react'
import Link from 'next/link'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'

interface StatCardProps {
  label: string
  value: string
  subValue?: string
  trend?: 'up' | 'down' | 'neutral'
}

function StatCard({ label, value, subValue, trend }: StatCardProps) {
  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-4">
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-gray-100">{value}</p>
      {subValue && (
        <p className={`mt-1 text-xs ${trend === 'up' ? 'text-green-400' :
            trend === 'down' ? 'text-red-400' :
              'text-gray-400'
          }`}>
          {trend === 'up' ? '↑' : trend === 'down' ? '↓' : ''} {subValue}
        </p>
      )}
    </div>
  )
}

function TopSitesList({ sites }: { sites: Array<{ domain: string; totalSeconds: number; totalVisits: number }> }) {
  const maxTime = Math.max(...sites.map(s => s.totalSeconds), 1)

  return (
    <div className="space-y-3">
      {sites.slice(0, 5).map((site) => (
        <div key={site.domain} className="flex items-center gap-3">
          <img
            src={`https://www.google.com/s2/favicons?domain=${site.domain}&sz=32`}
            alt=""
            className="h-5 w-5 rounded"
            onError={(e) => { (e.target as HTMLImageElement).src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect fill="%23434" width="16" height="16"/></svg>' }}
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <p className="truncate text-sm font-medium text-gray-200">{site.domain}</p>
              <p className="text-xs text-gray-400">{formatDuration(site.totalSeconds)}</p>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-gray-800">
              <div
                className="h-full rounded-full bg-blue-500"
                style={{ width: `${(site.totalSeconds / maxTime) * 100}%` }}
              />
            </div>
          </div>
          <span className="text-xs text-gray-500">{site.totalVisits} visits</span>
        </div>
      ))}
    </div>
  )
}

function HourlyChart({ data }: { data: Array<{ hour: number; totalSeconds: number }> }) {
  const chartData = Array.from({ length: 24 }, (_, i) => {
    const hourData = data.find(d => d.hour === i)
    return {
      hour: i,
      time: hourData?.totalSeconds || 0,
    }
  })

  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
        <XAxis
          dataKey="hour"
          tick={{ fontSize: 10, fill: '#6b7280' }}
          tickFormatter={(v) => `${v}:00`}
          interval={3}
        />
        <YAxis tick={{ fontSize: 10, fill: '#6b7280' }} />
        <Tooltip
          contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
          labelStyle={{ color: '#9ca3af' }}
          formatter={(value: number) => [formatDuration(value), 'Time']}
          labelFormatter={(label) => `${label}:00`}
        />
        <Bar dataKey="time" radius={[4, 4, 0, 0]}>
          {chartData.map((entry, index) => (
            <Cell key={index} fill={entry.time > 0 ? '#3b82f6' : '#374151'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

function PomodoroWidget({ enabled }: { enabled: boolean }) {
  const [timeLeft, setTimeLeft] = useState(0)
  const [isActive, setIsActive] = useState(false)
  const [mode, setMode] = useState<'work' | 'rest'>('work')

  useEffect(() => {
    if (!enabled || !isActive) return
    const interval = setInterval(() => {
      setTimeLeft(t => Math.max(0, t - 1))
    }, 1000)
    return () => clearInterval(interval)
  }, [enabled, isActive])

  if (!enabled) return null

  const minutes = Math.floor(timeLeft / 60)
  const seconds = timeLeft % 60

  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-200">Pomodoro</h3>
        <span className={`text-xs px-2 py-0.5 rounded ${mode === 'work' ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}`}>
          {mode === 'work' ? 'Work' : 'Rest'}
        </span>
      </div>
      <div className="mt-3 text-center">
        <p className="text-3xl font-mono text-gray-100">
          {timeLeft > 0 ? `${minutes}:${seconds.toString().padStart(2, '0')}` : '25:00'}
        </p>
      </div>
      <div className="mt-3 flex gap-2">
        {!isActive ? (
          <button
            onClick={() => { setIsActive(true); setTimeLeft(25 * 60); setMode('work') }}
            className="flex-1 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Start
          </button>
        ) : (
          <button
            onClick={() => { setIsActive(false); setTimeLeft(0) }}
            className="flex-1 rounded-lg bg-gray-700 px-3 py-2 text-sm font-medium text-gray-200 hover:bg-gray-600"
          >
            Stop
          </button>
        )}
      </div>
    </div>
  )
}

function getDateRange(range: string) {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)

  let from: Date
  let to: Date = today

  switch (range) {
    case '7d':
      from = new Date(today)
      from.setDate(from.getDate() - 7)
      break
    case '30d':
      from = new Date(today)
      from.setDate(from.getDate() - 30)
      break
    case '90d':
      from = new Date(today)
      from.setDate(from.getDate() - 90)
      break
    default:
      from = yesterday
      to = yesterday
  }

  return { from: from.toISOString().split('T')[0], to: to.toISOString().split('T')[0] }
}

function getTodayRange() {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  return {
    todayFrom: today.toISOString().split('T')[0],
    todayTo: today.toISOString().split('T')[0],
    yesterdayFrom: yesterday.toISOString().split('T')[0],
    yesterdayTo: yesterday.toISOString().split('T')[0],
  }
}

interface SummaryData {
  totalSeconds: number
  totalVisits: number
  uniqueSites: number
  dailyTotals: Array<{ date: string; totalSeconds: number; totalVisits: number }>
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

export default function DashboardPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const [params, setParams] = useState<{ range?: string }>({})
  const [loading, setLoading] = useState(true)
  const [summary, setSummary] = useState<SummaryData | null>(null)
  const [compare, setCompare] = useState<CompareData | null>(null)
  const [pomodoroEnabled, setPomodoroEnabled] = useState(false)
  const [activeGoals, setActiveGoals] = useState<any[]>([])
  const [activeFocusBlock, setActiveFocusBlock] = useState<any>(null)
  const [pendingSuggestion, setPendingSuggestion] = useState<any>(null)

  useEffect(() => {
    searchParams.then(setParams)
  }, [searchParams])

  useEffect(() => {
    async function fetchData() {
      setLoading(true)
      try {
        const { todayFrom, todayTo, yesterdayFrom, yesterdayTo } = getTodayRange()

        const [summaryRes, compareRes, settingsRes, goalsRes, suggestionsRes] = await Promise.all([
          fetch(`/api/stats/summary?from=${todayFrom}&to=${todayTo}`),
          fetch(`/api/stats/compare?from=${todayFrom}&to=${todayTo}&prevFrom=${yesterdayFrom}&prevTo=${yesterdayTo}`),
          fetch('/api/settings'),
          fetch('/api/goals').catch(() => null),
          fetch('/api/ai/suggestions?status=pending&limit=1').catch(() => null),
        ])

        const summaryData = await summaryRes.json()
        const compareData = await compareRes.json()
        const settingsData = await settingsRes.json()

        setSummary(summaryData)
        setCompare(compareData)
        setPomodoroEnabled(settingsData.pomodoro?.isEnabled || false)
        setActiveFocusBlock(settingsData.activeFocusBlock || null)

        if (goalsRes?.ok) {
          const goalsData = await goalsRes.json()
          setActiveGoals(goalsData.goals?.slice(0, 3) || [])
        }
        if (suggestionsRes?.ok) {
          const suggestionsData = await suggestionsRes.json()
          setPendingSuggestion(suggestionsData.suggestions?.[0] || null)
        }
      } catch (err) {
        console.error('Failed to fetch dashboard data:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const hourlyData = useMemo(() => {
    if (!summary?.dailyTotals) return []
    return summary.dailyTotals.map((d: any, i: number) => ({
      hour: i,
      totalSeconds: d.totalSeconds,
    }))
  }, [summary])

  const timeChange = compare?.delta?.totalSeconds
  const timeChangePercent = compare?.delta?.totalSecondsPercent

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Loading...</div>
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
                <p className="text-xs text-indigo-300">
                  Working on: &ldquo;{activeFocusBlock.intentText}&rdquo;
                </p>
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Time Today"
          value={formatDuration(summary?.totalSeconds || 0)}
        />
        <StatCard
          label="Sites Visited"
          value={String(summary?.uniqueSites || 0)}
        />
        <StatCard
          label="Total Sessions"
          value={String(summary?.totalVisits || 0)}
        />
        <StatCard
          label="vs Yesterday"
          value={timeChange !== undefined ? formatDuration(Math.abs(timeChange)) : '0s'}
          subValue={timeChangePercent !== undefined ? `${Math.abs(Math.round(timeChangePercent))}%` : undefined}
          trend={(timeChange ?? 0) >= 0 ? 'up' : 'down'}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-4 lg:col-span-3">
          <h3 className="mb-4 text-sm font-medium text-gray-200">Top Sites</h3>
          <TopSitesList sites={summary?.topSites || []} />
        </div>

        <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-4 lg:col-span-2">
          <h3 className="mb-4 text-sm font-medium text-gray-200">Hourly Activity</h3>
          <HourlyChart data={hourlyData} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <PomodoroWidget enabled={pomodoroEnabled} />
        </div>

        {/* Goals Widget */}
        {activeGoals.length > 0 && (
          <div className="lg:col-span-1 rounded-xl border border-gray-800 bg-gray-900/50 p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-blue-400" />
                <h3 className="text-sm font-medium text-gray-200">Your Goals</h3>
              </div>
              <Link href="/goals" className="text-xs text-blue-400 hover:text-blue-300 transition-colors">
                View all
              </Link>
            </div>
            <div className="space-y-3">
              {activeGoals.map((goal) => {
                const pct = goal.currentSeconds && goal.targetSeconds
                  ? Math.min(100, Math.round((goal.currentSeconds / goal.targetSeconds) * 100))
                  : 0
                const isLimit = goal.goalType?.includes('limit')
                return (
                  <div key={goal.id}>
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-xs text-gray-300 truncate max-w-[65%]">
                        {goal.label || goal.domain || goal.goalType}
                      </p>
                      <span className="text-xs text-gray-500">{pct}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-gray-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${isLimit
                            ? (pct > 90 ? 'bg-red-500' : 'bg-blue-500')
                            : (pct >= 100 ? 'bg-green-500' : 'bg-blue-500')
                          }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* AI Suggestion Card */}
        {pendingSuggestion && (
          <div className="lg:col-span-1 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-100 mb-1">{pendingSuggestion.title}</p>
                <p className="text-xs text-gray-400 leading-relaxed">{pendingSuggestion.body}</p>
                {pendingSuggestion.ctaText && pendingSuggestion.ctaAction && (
                  <Link
                    href={`/${pendingSuggestion.ctaAction.replace('view_', '').replace('_', '/')}`}
                    className="mt-3 inline-block text-xs font-medium text-blue-400 hover:text-blue-300 transition-colors"
                  >
                    {pendingSuggestion.ctaText} →
                  </Link>
                )}
              </div>
              <button
                onClick={async () => {
                  await fetch(`/api/ai/suggestions/${pendingSuggestion.id}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'dismiss' }),
                  })
                  setPendingSuggestion(null)
                }}
                className="shrink-0 rounded-lg p-1 text-gray-500 hover:bg-gray-800 hover:text-gray-300 transition-colors"
                title="Dismiss"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
