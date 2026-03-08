'use client'

import { useEffect, useState, useMemo, use } from 'react'
import { formatDuration } from '@/lib/utils/time'
import { getCategoryForDomain } from '@/lib/utils/categories'
import { getDateRange, getDefaultDateRange } from '@/lib/utils/date-range'
import { AnalyticsHeader } from '@/components/analytics/AnalyticsHeader'
import { TabNav } from '@/components/analytics/TabNav'
import { KpiCard } from '@/components/analytics/KpiCard'
import { ActivityDistributionChart } from '@/components/analytics/ActivityDistributionChart'
import { CategoryBreakdown } from '@/components/analytics/CategoryBreakdown'
import { ActivityIntensityHeatmap } from '@/components/analytics/ActivityIntensityHeatmap'
import { AIIntelligenceHub } from '@/components/analytics/AIIntelligenceHub'
import { SitesTab } from '@/components/analytics/SitesTab'
import { FocusTab } from '@/components/analytics/FocusTab'
import { GoalsTab } from '@/components/analytics/GoalsTab'

const CATEGORY_COLORS: Record<string, string> = {
  Work: '#6366f1',
  Entertainment: '#8b5cf6',
  Social: '#a78bfa',
  Education: '#34d399',
  News: '#f59e0b',
  Shopping: '#ec4899',
  Health: '#10b981',
  Other: '#6b7280',
}

export default function AnalyticsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const resolvedParams = use(searchParams)
  const [range, setRange] = useState(resolvedParams.range || getDefaultDateRange())
  const [activeTab, setActiveTab] = useState('overview')
  const [isComparing, setIsComparing] = useState(true)
  const [loading, setLoading] = useState(true)

  const [summary, setSummary] = useState<any>(null)
  const [heatmap, setHeatmap] = useState<any>(null)
  const [compare, setCompare] = useState<any>(null)

  // Sync range state with URL search params when they change externally
  useEffect(() => {
    if (resolvedParams.range && resolvedParams.range !== range) {
      setRange(resolvedParams.range)
    }
  }, [resolvedParams.range])

  useEffect(() => {
    async function fetchData() {
      setLoading(true)
      try {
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
  }, [range])

  const categoryData = useMemo(() => {
    if (!summary?.topSites) return []
    const counts: Record<string, number> = {}
    summary.topSites.forEach((site: any) => {
      const cat = getCategoryForDomain(site.domain)
      counts[cat] = (counts[cat] || 0) + site.totalSeconds
    })

    const total = Object.values(counts).reduce((a, b) => a + b, 0)
    return Object.entries(counts)
      .map(([name, val]) => ({
        name,
        totalSeconds: val,
        color: CATEGORY_COLORS[name] || CATEGORY_COLORS.Other,
        percentage: total > 0 ? Math.round((val / total) * 100) : 0
      }))
      .sort((a, b) => b.totalSeconds - a.totalSeconds)
  }, [summary])

  const chartData = useMemo(() => {
    if (!summary?.dailyTotals) return []
    const { from, to } = getDateRange(range)
    
    const daysDiff = Math.ceil((new Date(to).getTime() - new Date(from).getTime()) / (1000 * 60 * 60 * 24))
    
    // For >30 days, aggregate by week
    if (daysDiff > 30) {
      const weeklyMap = new Map<string, { totalSeconds: number; focusSeconds: number }>()
      
      summary.dailyTotals.forEach((d: any) => {
        const date = new Date(d.date)
        const weekStart = new Date(date)
        weekStart.setDate(date.getDate() - date.getDay())
        const weekKey = weekStart.toISOString().split('T')[0]
        
        if (!weeklyMap.has(weekKey)) {
          weeklyMap.set(weekKey, { totalSeconds: 0, focusSeconds: 0 })
        }
        const week = weeklyMap.get(weekKey)!
        week.totalSeconds += d.totalSeconds
        week.focusSeconds += d.focusSeconds
      })
      
      return Array.from(weeklyMap.entries()).map(([weekStart, stats]) => ({
        date: weekStart,
        totalSeconds: stats.totalSeconds,
        productiveSeconds: stats.focusSeconds,
        label: `Week of ${new Date(weekStart).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
      })).sort((a, b) => a.date.localeCompare(b.date))
    }
    
    // For shorter ranges, show daily
    const dates: string[] = []
    const current = new Date(from)
    const end = new Date(to)
    while (current <= end) {
      dates.push(current.toISOString().split('T')[0])
      current.setDate(current.getDate() + 1)
    }
    
    const activityMap = new Map<string, { totalSeconds: number; focusSeconds: number }>(
      summary.dailyTotals.map((d: any) => [d.date, { totalSeconds: d.totalSeconds, focusSeconds: d.focusSeconds }])
    )
    
    return dates.map(date => {
      const d = activityMap.get(date)
      return {
        date,
        totalSeconds: d?.totalSeconds ?? 0,
        productiveSeconds: d?.focusSeconds ?? 0
      }
    })
  }, [summary, range])

  const focusEfficiency = useMemo(() => {
    if (!summary || summary.totalSeconds === 0) return 0
    return Math.round((summary.focusSeconds / summary.totalSeconds) * 100)
  }, [summary])

  const focusTrendPercent = useMemo(() => {
    if (!isComparing || !compare) return 0
    const current = compare.current?.focusSeconds ?? 0
    const previous = compare.previous?.focusSeconds ?? 0
    if (previous === 0) return current > 0 ? 100 : 0
    return Math.round(((current - previous) / previous) * 100 * 10) / 10
  }, [compare, isComparing])

  const getDaysInRange = (rangeValue: string) => {
    switch (rangeValue) {
      case '7d': return 7
      case '15d': return 15
      case '30d': return 30
      default: return 1
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-950">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
          <p className="text-gray-400 font-medium animate-pulse">Analyzing your activity...</p>
        </div>
      </div>
    )
  }

  const renderOverview = () => (
    <>
      {/* KPI Overview */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Total Time"
          value={formatDuration(summary?.totalSeconds || 0)}
          subValue={`Spent across ${summary?.uniqueSites || 0} sites`}
          trend={isComparing && compare ? {
            value: Math.abs(Math.round(compare.delta.totalSecondsPercent)),
            positive: compare.delta.totalSeconds >= 0
          } : undefined}
        />
        <KpiCard
          label="Sites Visited"
          value={String(summary?.uniqueSites || 0)}
          subValue="Unique domains active"
          trend={isComparing && compare ? {
            value: Math.abs(Math.round(compare.delta.totalVisitsPercent)),
            positive: compare.delta.totalVisits >= 0
          } : undefined}
        />
        <KpiCard
          label="Productive Time"
          value={formatDuration(summary?.focusSeconds ?? 0)}
          subValue={`${focusEfficiency}% focus efficiency score`}
          trend={isComparing && compare ? {
            value: Math.abs(focusTrendPercent),
            positive: focusTrendPercent >= 0
          } : undefined}
        />
        <KpiCard
          label="Daily Average"
          value={formatDuration(Math.round((summary?.totalSeconds || 0) / (range === '7d' ? 7 : range === '30d' ? 30 : 90)))}
          subValue="Stable vs previous period"
          percentage="~0.0%"
        />
      </section>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6">
        <ActivityDistributionChart 
          data={chartData} 
          chartLabel={(() => {
            const { from, to } = getDateRange(range)
            const daysDiff = Math.ceil((new Date(to).getTime() - new Date(from).getTime()) / (1000 * 60 * 60 * 24))
            return daysDiff > 30 ? 'Weekly' : 'Daily'
          })()}
        />
      </div>

      {/* Bottom visualized row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CategoryBreakdown
          categories={categoryData}
          totalSites={summary?.uniqueSites || 0}
        />
        <ActivityIntensityHeatmap
          data={heatmap?.rows || []}
        />
      </div>
    </>
  )

  return (
    <div className="flex-1 bg-gray-950 flex flex-col">
      <AnalyticsHeader
        range={range}
        onRangeChange={setRange}
        onExport={() => alert('Exporting data...')}
        isComparing={isComparing}
        onCompareToggle={() => setIsComparing(!isComparing)}
      />

      <TabNav activeTab={activeTab} onTabChange={setActiveTab} />

      <main className="p-8">
        {activeTab === 'ai' ? (
          <AIIntelligenceHub />
        ) : activeTab === 'sites' ? (
          <SitesTab summary={summary} heatmap={heatmap} />
        ) : activeTab === 'focus' ? (
          <FocusTab summary={summary} />
        ) : activeTab === 'goals' ? (
          <GoalsTab />
        ) : (
          <div className="space-y-6">
            {renderOverview()}
          </div>
        )}
      </main>
    </div>
  )
}
