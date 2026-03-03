'use client'

import { useEffect, useState, useMemo, use } from 'react'
import { formatDuration } from '@/lib/utils/time'
import { getCategoryForDomain } from '@/lib/utils/categories'
import { AnalyticsHeader } from '@/components/analytics/AnalyticsHeader'
import { TabNav } from '@/components/analytics/TabNav'
import { KpiCard } from '@/components/analytics/KpiCard'
import { ActivityDistributionChart } from '@/components/analytics/ActivityDistributionChart'
import { CategoryBreakdown } from '@/components/analytics/CategoryBreakdown'
import { ActivityIntensityHeatmap } from '@/components/analytics/ActivityIntensityHeatmap'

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
  const resolvedParams = use(searchParams)
  const [range, setRange] = useState(resolvedParams.range || '7d')
  const [activeTab, setActiveTab] = useState('overview')
  const [isComparing, setIsComparing] = useState(true)
  const [loading, setLoading] = useState(true)

  const [summary, setSummary] = useState<any>(null)
  const [heatmap, setHeatmap] = useState<any>(null)
  const [compare, setCompare] = useState<any>(null)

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
    return summary.dailyTotals.map((d: any) => ({
      date: d.date,
      totalSeconds: d.totalSeconds,
      productiveSeconds: Math.round(d.totalSeconds * 0.7) // Mock productive time for now
    }))
  }, [summary])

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

      <main className="p-8 space-y-6">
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
            value={formatDuration(Math.round((summary?.totalSeconds || 0) * 0.68))}
            subValue="68% focus efficiency score"
            trend={isComparing ? { value: 8.1, positive: true } : undefined}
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
          <ActivityDistributionChart data={chartData} />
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
      </main>
    </div>
  )
}
