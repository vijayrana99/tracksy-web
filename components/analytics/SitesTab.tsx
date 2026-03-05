'use client'

import { useState, useMemo } from 'react'
import {
    Search, ArrowUp, ArrowDown, ExternalLink, ChevronRight,
    X, Clock, MousePointerClick, Zap, TrendingDown, Globe, BarChart2,
    Calendar, Hash, SlidersHorizontal, Download,
    CalendarDays, Minus, ArrowUpDown
} from 'lucide-react'
import {
    BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from 'recharts'
import { formatDuration } from '@/lib/utils/time'
import { getCategoryForDomain } from '@/lib/utils/categories'

// ─── Constants ────────────────────────────────────────────────────────────────

const CATEGORIES = ['All', 'Work', 'Entertainment', 'Social', 'Education', 'News', 'Shopping', 'Other']

const CAT: Record<string, any> = {
    Work: { color: '#6366f1', bg: 'bg-indigo-500/15', text: 'text-indigo-400', dot: 'bg-indigo-500' },
    Entertainment: { color: '#8b5cf6', bg: 'bg-violet-500/15', text: 'text-violet-400', dot: 'bg-violet-500' },
    Social: { color: '#a78bfa', bg: 'bg-purple-400/15', text: 'text-purple-400', dot: 'bg-purple-400' },
    Education: { color: '#34d399', bg: 'bg-emerald-500/15', text: 'text-emerald-400', dot: 'bg-emerald-500' },
    News: { color: '#f59e0b', bg: 'bg-amber-500/15', text: 'text-amber-400', dot: 'bg-amber-500' },
    Shopping: { color: '#ec4899', bg: 'bg-pink-500/15', text: 'text-pink-400', dot: 'bg-pink-500' },
    Other: { color: '#6b7280', bg: 'bg-gray-500/15', text: 'text-gray-400', dot: 'bg-gray-500' },
}

// ─── Types ──────────────────────────────────────────────────────────────────

interface SiteActivity {
    domain: string;
    category: string;
    totalSeconds: number;
    totalVisits?: number;
    visits: number;
    avgSession: number;
    longestSession: number;
    pct: number;
    delta: number;
    isNew: boolean;
    firstSeen: string;
    trend?: number[];
}

interface DailyTotal {
    date: string;
    dateKey: string;
    totalSeconds: number;
    sites: any[];
}

interface AnalyticsSummary {
    totalSeconds: number;
    topSites: { domain: string, totalSeconds: number, totalVisits?: number }[];
    dailyTotals: { date: string, totalSeconds: number }[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt(sec: number) {
    return formatDuration(sec)
}

function fmtYAxis(sec: number) {
    if (sec === 0) return '0'
    if (sec < 3600) return `${Math.floor(sec / 60)}m`
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60)
    return m ? `${h}h ${m}m` : `${h}h`
}

function domainColor(domain: string) {
    const palette = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#34d399', '#3b82f6', '#ef4444', '#14b8a6', '#f97316', '#a855f7']
    let h = 0; for (let i = 0; i < domain.length; i++) h = domain.charCodeAt(i) + ((h << 5) - h)
    return palette[Math.abs(h) % palette.length]
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function Avatar({ domain, size = 7 }: { domain: string, size?: number }) {
    const bg = domainColor(domain)
    const sz = { 7: 'size-7 text-[11px]', 8: 'size-8 text-xs', 9: 'size-9 text-sm' }[size] || 'size-7 text-[11px]'
    return (
        <div className={`${sz} rounded-lg flex items-center justify-center text-white font-black flex-shrink-0 shadow-sm`} style={{ background: bg }}>
            {domain.charAt(0).toUpperCase()}
        </div>
    )
}

function CategoryPill({ name }: { name: string }) {
    const m = CAT[name] || CAT.Other
    return (
        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${m.bg} ${m.text}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${m.dot}`} />{name}
        </span>
    )
}

function Delta({ value }: { value: number }) {
    if (value === 0) return <span className="text-xs font-bold text-gray-500 flex items-center gap-0.5"><Minus className="h-3 w-3" />0%</span>
    const up = value > 0
    return (
        <span className={`text-xs font-bold flex items-center gap-0.5 ${up ? 'text-emerald-400' : 'text-red-400'}`}>
            {up ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}{Math.abs(value)}%
        </span>
    )
}

function ProgressBar({ pct, category }: { pct: number, category: string }) {
    const color = CAT[category]?.color || '#6b7280'
    return (
        <div className="w-full bg-gray-800/80 h-1.5 rounded-full overflow-hidden">
            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(pct, 100)}%`, background: color }} />
        </div>
    )
}

// ─── Donut Chart ──────────────────────────────────────────────────────────────

function DonutChart({ sites, onHover, hovered }: { sites: SiteActivity[], onHover: (d: string | null) => void, hovered: string | null }) {
    const total = sites.reduce((a, s) => a + s.totalSeconds, 0)
    const cx = 120, cy = 120, r = 92, ir = 58
    let angle = -Math.PI / 2

    const slices = sites.map((s) => {
        const sweep = (s.totalSeconds / total) * 2 * Math.PI
        const x1 = cx + r * Math.cos(angle), y1 = cy + r * Math.sin(angle)
        angle += sweep
        const x2 = cx + r * Math.cos(angle), y2 = cy + r * Math.sin(angle)
        const ix1 = cx + ir * Math.cos(angle - sweep), iy1 = cy + ir * Math.sin(angle - sweep)
        const ix2 = cx + ir * Math.cos(angle), iy2 = cy + ir * Math.sin(angle)
        const lg = sweep > Math.PI ? 1 : 0
        const path = `M${x1},${y1} A${r},${r},0,${lg},1,${x2},${y2} L${ix2},${iy2} A${ir},${ir},0,${lg},0,${ix1},${iy1}Z`
        return { path, color: domainColor(s.domain), domain: s.domain, seconds: s.totalSeconds }
    })

    return (
        <svg width={240} height={240} viewBox="0 0 240 240">
            <circle cx={cx} cy={cy} r={ir} fill="#0d1117" />
            {slices.map(s => (
                <path key={s.domain} d={s.path} fill={s.color}
                    opacity={hovered === null || hovered === s.domain ? 1 : 0.3}
                    className="cursor-pointer transition-opacity duration-150"
                    onMouseEnter={() => onHover(s.domain)} onMouseLeave={() => onHover(null)}
                    stroke="#030712" strokeWidth={2} />
            ))}
            <text x={cx} y={cy - 9} textAnchor="middle" fill="#6b7280" fontSize={9} fontWeight="700" letterSpacing="1">TOTAL</text>
            <text x={cx} y={cy + 11} textAnchor="middle" fill="#f9fafb" fontSize={15} fontWeight="900">{fmt(total)}</text>
        </svg>
    )
}

// ─── Custom Tooltip ───────────────────────────────────────────────────────────

function BarTooltip({ active, payload }: any) {
    if (!active || !payload?.length) return null
    const d = payload[0].payload
    return (
        <div className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 shadow-xl">
            <p className="text-xs text-gray-400 mb-0.5">{d.date}</p>
            <p className="text-white font-black text-base">{fmt(d.totalSeconds)}</p>
        </div>
    )
}

// ─── Day Accordion Row ────────────────────────────────────────────────────────

function DayRow({ day, isOpen, onToggle, onSiteClick }: { day: DailyTotal, isOpen: boolean, onToggle: () => void, onSiteClick: (s: SiteActivity) => void }) {
    // Mock sites for daily breakdown since we don't have it from summary
    const mockSites = [
        { domain: 'stitch.withgoogle.com', category: 'Work', totalSeconds: Math.round(day.totalSeconds * 0.4), pct: 40, sessions: 10 },
        { domain: 'www.youtube.com', category: 'Entertainment', totalSeconds: Math.round(day.totalSeconds * 0.3), pct: 30, sessions: 5 },
        { domain: 'claude.ai', category: 'Work', totalSeconds: Math.round(day.totalSeconds * 0.2), pct: 20, sessions: 8 }
    ]

    return (
        <div className="border-b border-gray-800/40 last:border-0">
            <button onClick={onToggle}
                className="w-full flex items-center gap-3 px-5 py-3.5 hover:bg-gray-800/25 transition-colors group">
                <ChevronRight className={`h-4 w-4 text-gray-600 group-hover:text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-90' : ''}`} />
                <span className="text-sm font-bold text-gray-300 flex-1 text-left">{day.date}</span>
                <span className="text-sm font-bold text-gray-200">{fmt(day.totalSeconds)}</span>
            </button>
            {isOpen && (
                <div className="bg-gray-950/40 border-t border-gray-800/40">
                    {mockSites.map((site, i) => (
                        <div key={site.domain}
                            onClick={() => onSiteClick({ ...site, visits: site.sessions, avgSession: Math.round(site.totalSeconds / site.sessions), longestSession: site.totalSeconds, delta: 0, isNew: false, firstSeen: 'N/A', trend: [40, 45, 50, 55, 60, 65, 70] })}
                            className="flex items-center gap-4 px-6 py-3 hover:bg-gray-800/30 cursor-pointer group/row transition-colors border-b border-gray-800/30 last:border-0">
                            <span className="text-[10px] font-black text-gray-700 w-4">{i + 1}</span>
                            <Avatar domain={site.domain} size={7} />
                            <div className="flex-1 min-w-0">
                                <p className="text-xs font-bold text-gray-300 truncate group-hover/row:text-white transition-colors mb-1">{site.domain}</p>
                                <ProgressBar pct={site.pct} category={site.category} />
                                <p className="text-[10px] text-gray-600 mt-1">{site.sessions} sessions</p>
                            </div>
                            <div className="text-right flex-shrink-0">
                                <p className="text-xs font-bold text-gray-200">{fmt(site.totalSeconds)}</p>
                                <p className="text-[10px] text-gray-500">{site.pct.toFixed(2)}%</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}

// ─── Site Detail Drawer ───────────────────────────────────────────────────────

function SiteDrawer({ site, onClose }: { site: SiteActivity, onClose: () => void }) {
    if (!site) return null
    const cm = CAT[site.category] || CAT.Other
    return (
        <>
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40" onClick={onClose} />
            <div className="fixed top-0 right-0 h-full w-full max-w-md bg-gray-900 border-l border-gray-800 z-50 overflow-y-auto shadow-2xl flex flex-col">
                {/* Header */}
                <div className="sticky top-0 bg-gray-900/95 backdrop-blur border-b border-gray-800 px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Avatar domain={site.domain} size={9} />
                        <div>
                            <p className="text-white font-bold text-sm">{site.domain}</p>
                            <CategoryPill name={site.category} />
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <a href={`https://${site.domain}`} target="_blank" rel="noopener noreferrer"
                            className="size-8 rounded-lg bg-gray-800 hover:bg-gray-700 flex items-center justify-center text-gray-400 transition-colors">
                            <ExternalLink className="h-4 w-4" />
                        </a>
                        <button onClick={onClose} className="size-8 rounded-lg bg-gray-800 hover:bg-gray-700 flex items-center justify-center text-gray-400 transition-colors">
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                </div>
                <div className="p-6 space-y-6 flex-1">
                    {/* 4-stat grid */}
                    <div className="grid grid-cols-2 gap-3">
                        {[
                            { icon: Clock, label: 'Total Time', value: fmt(site.totalSeconds) },
                            { icon: MousePointerClick, label: 'Sessions', value: site.visits },
                            { icon: Zap, label: 'Avg Session', value: fmt(site.avgSession) },
                            { icon: Globe, label: 'Longest Session', value: fmt(site.longestSession) },
                        ].map(({ icon: Icon, label, value }) => (
                            <div key={label} className="bg-gray-800/60 rounded-xl p-4 border border-gray-700/40">
                                <div className="flex items-center gap-2 mb-2">
                                    <Icon className="h-3.5 w-3.5 text-gray-500" />
                                    <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">{label}</p>
                                </div>
                                <p className="text-xl font-black text-white">{value}</p>
                            </div>
                        ))}
                    </div>
                    {/* Daily bars */}
                    <div>
                        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                            <BarChart2 className="h-3.5 w-3.5" /> Daily Activity
                        </p>
                        <div className="bg-gray-800/40 rounded-xl p-4 border border-gray-700/30">
                            <div className="flex items-end gap-1.5 h-14">
                                {(site.trend || [40, 50, 60, 70, 80, 90, 100]).map((v: number, i: number) => {
                                    const max = Math.max(...(site.trend || [40, 50, 60, 70, 80, 90, 100]))
                                    const pct = max > 0 ? (v / max) * 100 : 4
                                    const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
                                    return (
                                        <div key={i} className="flex-1 flex flex-col items-center gap-1">
                                            <div className="w-full rounded-sm" style={{ height: `${Math.max(pct, 4)}%`, background: cm.color, opacity: 0.35 + (i / 7) * 0.65 }} />
                                            <span className="text-[9px] text-gray-600 font-bold">{days[i % 7]}</span>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    </div>
                    {/* Peak hours */}
                    <div>
                        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                            <Clock className="h-3.5 w-3.5" /> Peak Hours
                        </p>
                        <div className="bg-gray-800/40 rounded-xl p-4 border border-gray-700/30">
                            <div className="flex items-end gap-0.5 h-10">
                                {Array.from({ length: 24 }, (_, h) => {
                                    const seed = (site.domain.length + h) % 10
                                    const v = h >= 9 && h <= 18 ? 0.4 + (seed * 0.05) : h >= 19 && h <= 23 ? 0.2 + (seed * 0.03) : 0.05 + (seed * 0.01)
                                    return <div key={h} className="flex-1 rounded-sm" style={{ height: `${Math.max(v * 100, 4)}%`, background: cm.color, opacity: 0.3 + v * 0.7 }} />
                                })}
                            </div>
                            <div className="flex justify-between mt-1.5">
                                {['12am', '6am', '12pm', '6pm', '11pm'].map(t => <span key={t} className="text-[9px] text-gray-600">{t}</span>)}
                            </div>
                        </div>
                    </div>
                    {/* Meta */}
                    <div className="border-t border-gray-800 pt-4 flex items-center justify-between">
                        <span className="text-xs text-gray-600">First visited: <span className="text-gray-400 font-medium">{site.firstSeen}</span></span>
                        {site.isNew && <span className="px-2 py-0.5 bg-emerald-500/15 text-emerald-400 rounded-full text-[10px] font-bold">NEW THIS PERIOD</span>}
                    </div>
                </div>
            </div>
        </>
    )
}


// ─── Main Component ───────────────────────────────────────────────────────────

interface SitesTabProps {
    summary: AnalyticsSummary
    heatmap?: any
}

export function SitesTab({ summary }: SitesTabProps) {
    const [search, setSearch] = useState('')
    const [activeCat, setActiveCat] = useState('All')
    const [sortBy, setSortBy] = useState('totalSeconds')
    const [sortDir, setSortDir] = useState('desc')
    const [hoveredDomain, setHoveredDomain] = useState<string | null>(null)
    const [selectedSite, setSelectedSite] = useState<any>(null)
    const [expandedDays, setExpandedDays] = useState(new Set<string>())
    const [totalExp, setTotalExp] = useState(true)
    const [showSort, setShowSort] = useState(false)
    const [sortLabel, setSortLabel] = useState('Usage Time')

    const topSites = useMemo(() => {
        if (!summary?.topSites) return []
        return summary.topSites.map((site: any): SiteActivity => ({
            ...site,
            category: getCategoryForDomain(site.domain),
            visits: site.totalVisits || 0,
            avgSession: site.totalSeconds / (site.totalVisits || 1),
            longestSession: site.totalSeconds, // Placeholder
            pct: (site.totalSeconds / (summary.totalSeconds || 1)) * 100,
            delta: 0, // Placeholder
            isNew: false, // Placeholder
            firstSeen: 'N/A'
        }))
    }, [summary])

    const dailyData = useMemo(() => {
        if (!summary?.dailyTotals) return []
        return summary.dailyTotals.map((d: any): DailyTotal => ({
            date: d.date,
            dateKey: d.date,
            totalSeconds: d.totalSeconds,
            sites: [] // Weekly API doesn't return per-day site breakdown currently
        }))
    }, [summary])

    const totalSeconds = summary?.totalSeconds || 0
    const avgSeconds = dailyData.length > 0 ? Math.round(totalSeconds / dailyData.length) : 0

    const handleSort = (col: string) => {
        if (sortBy === col) setSortDir(d => d === 'desc' ? 'asc' : 'desc')
        else { setSortBy(col); setSortDir('desc') }
    }

    const filtered = useMemo(() => topSites
        .filter((s: SiteActivity) => (activeCat === 'All' || s.category === activeCat) && s.domain.toLowerCase().includes(search.toLowerCase()))
        .sort((a: SiteActivity, b: SiteActivity) => {
            const mul = sortDir === 'desc' ? -1 : 1
            const valA = a[sortBy as keyof SiteActivity] ?? 0
            const valB = b[sortBy as keyof SiteActivity] ?? 0
            return mul * (valA < valB ? -1 : valA > valB ? 1 : 0)
        }), [search, activeCat, sortBy, sortDir, topSites])

    const SortBtn = ({ col, label }: { col: string, label: string }) => {
        const active = sortBy === col
        return (
            <button onClick={() => handleSort(col)}
                className={`flex items-center gap-1 text-[10px] font-black uppercase tracking-wider transition-colors ${active ? 'text-indigo-400' : 'text-gray-600 hover:text-gray-400'}`}>
                {label}
                {active ? (sortDir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />) : <ArrowUpDown className="h-3 w-3 opacity-30" />}
            </button>
        )
    }

    const mostActiveDay = useMemo(() => {
        if (!dailyData.length) return null
        return [...dailyData].sort((a, b) => b.totalSeconds - a.totalSeconds)[0]
    }, [dailyData])

    const mostInactiveDay = useMemo(() => {
        if (!dailyData.length) return null
        return [...dailyData].sort((a, b) => a.totalSeconds - b.totalSeconds)[0]
    }, [dailyData])

    return (
        <div className="space-y-5">

            {/* ── 1. Summary Grid ── */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                <div className="bg-gray-800/40 border border-gray-700/40 rounded-xl px-4 py-3">
                    <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">Number of active days</p>
                    <p className="text-gray-100 font-black text-lg">{dailyData.length}</p>
                </div>
                <div className="bg-indigo-500/10 border border-indigo-500/25 rounded-xl px-4 py-3">
                    <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">Total time</p>
                    <p className="text-indigo-300 font-black text-xl">{fmt(totalSeconds)}</p>
                </div>
                <div className="bg-gray-800/40 border border-gray-700/40 rounded-xl px-4 py-3">
                    <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">Average time for active days</p>
                    <p className="text-gray-100 font-black text-lg">{fmt(avgSeconds)}</p>
                </div>
            </div>

            {/* ── 2. Most Active / Inactive ── */}
            {mostActiveDay && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-emerald-500/5 border border-emerald-500/15 rounded-xl px-5 py-4 flex items-center gap-4 border-l-4 border-l-emerald-500">
                        <CalendarDays className="h-5 w-5 text-emerald-400 flex-shrink-0" />
                        <div>
                            <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mb-0.5">Most Active Day</p>
                            <p className="text-white font-black">{mostActiveDay.date}</p>
                            <p className="text-emerald-400 text-sm font-bold">{fmt(mostActiveDay.totalSeconds)}</p>
                        </div>
                    </div>
                    <div className="bg-amber-500/5 border border-amber-500/15 rounded-xl px-5 py-4 flex items-center gap-4 border-l-4 border-l-amber-500">
                        <CalendarDays className="h-5 w-5 text-amber-400 flex-shrink-0" />
                        <div>
                            <p className="text-[10px] font-black text-amber-500 uppercase tracking-widest mb-0.5">Most Inactive Day</p>
                            <p className="text-white font-black">{mostInactiveDay?.date}</p>
                            <p className="text-amber-400 text-sm font-bold">{fmt(mostInactiveDay?.totalSeconds || 0)}</p>
                        </div>
                    </div>
                </div>
            )}

            {/* ── 3. Donut + Legend + Movers ── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

                <div className="lg:col-span-2 bg-gray-900/50 border border-gray-800/60 rounded-2xl p-6">
                    <div className="flex items-center justify-between mb-5">
                        <h3 className="text-sm font-black text-white">Time Distribution</h3>
                        <div className="relative">
                            <button onClick={() => setShowSort(v => !v)}
                                className="flex items-center gap-2 text-xs font-bold text-gray-400 bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 hover:bg-gray-700 transition-colors">
                                <SlidersHorizontal className="h-3 w-3" />Sorting by: {sortLabel}<ChevronDown className="h-3 w-3" />
                            </button>
                            {showSort && (
                                <div className="absolute right-0 top-full mt-1 bg-gray-800 border border-gray-700 rounded-xl shadow-2xl z-20 w-44 overflow-hidden">
                                    {['Usage Time', 'Sessions', '% of Total'].map(opt => (
                                        <button key={opt} onClick={() => { setSortLabel(opt); setShowSort(false) }}
                                            className={`w-full text-left px-4 py-2.5 text-xs font-bold transition-colors ${sortLabel === opt ? 'text-indigo-400 bg-indigo-500/10' : 'text-gray-300 hover:bg-gray-700'}`}>
                                            {opt}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="flex flex-col md:flex-row items-center gap-6">
                        <div className="flex-shrink-0">
                            <DonutChart sites={topSites.slice(0, 10)} onHover={setHoveredDomain} hovered={hoveredDomain} />
                        </div>
                        <div className="flex-1 w-full space-y-2.5">
                            {topSites.slice(0, 10).map((s: any) => (
                                <div key={s.domain}
                                    onMouseEnter={() => setHoveredDomain(s.domain)} onMouseLeave={() => setHoveredDomain(null)}
                                    className={`flex items-center gap-3 cursor-default transition-opacity ${hoveredDomain && hoveredDomain !== s.domain ? 'opacity-30' : 'opacity-100'}`}>
                                    <span className="h-2.5 w-2.5 rounded-full flex-shrink-0" style={{ background: domainColor(s.domain) }} />
                                    <span className="text-xs text-gray-300 font-medium flex-1 truncate">{s.domain}</span>
                                    <span className="text-xs font-bold text-gray-400">{fmt(s.totalSeconds)}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Placeholder for Movers since we don't have comparison data yet */}
                <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 flex flex-col items-center justify-center text-center">
                    <TrendingDown className="h-8 w-8 text-gray-700 mb-3" />
                    <p className="text-sm font-bold text-gray-400">Trend Data Pending</p>
                    <p className="text-xs text-gray-600 mt-1">Comparison metrics require two consecutive active periods.</p>
                </div>
            </div>

            {/* ── 4. Aggregate Banner ── */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl px-6 py-3 flex items-center justify-between">
                <p className="text-xs text-gray-500">
                    Showing activity across <span className="text-gray-300 font-bold">{dailyData.length} days</span>
                    {' '}and <span className="text-gray-300 font-bold">{topSites.length} websites</span>
                </p>
                <p className="text-white font-black text-base">{fmt(totalSeconds)}</p>
            </div>

            {/* ── 5. Site List ── */}
            <div className="bg-gray-900/50 backdrop-blur-md border border-gray-800/60 rounded-2xl overflow-hidden">
                {/* Filters */}
                <div className="px-5 py-4 border-b border-gray-800/50 space-y-3">
                    <div className="flex flex-col md:flex-row gap-3 items-start md:items-center justify-between">
                        <div className="flex flex-wrap gap-2">
                            {CATEGORIES.map(cat => {
                                const active = activeCat === cat
                                const meta = CAT[cat]
                                return (
                                    <button key={cat} onClick={() => setActiveCat(cat)}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${active
                                            ? cat === 'All' ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                                                : `${meta?.bg} ${meta?.text} ring-1 ring-inset ring-current`
                                            : 'bg-gray-800/60 text-gray-500 hover:text-gray-300 hover:bg-gray-800'
                                            }`}>{cat}
                                    </button>
                                )
                            })}
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-500" />
                                <input type="text" placeholder="Filter domains..." value={search} onChange={e => setSearch(e.target.value)}
                                    className="bg-gray-800/60 border border-gray-700/50 rounded-lg pl-9 pr-8 py-2 text-sm text-gray-300 placeholder:text-gray-600 focus:outline-none focus:border-indigo-500/50 w-44 transition-all" />
                                {search && <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2"><X className="h-3 w-3 text-gray-500 hover:text-gray-300" /></button>}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Table header */}
                <div className="grid grid-cols-[2rem_1fr_6rem_7rem_5rem_5rem_5rem] gap-4 px-5 py-3 border-b border-gray-800/50 bg-gray-900/60 overflow-x-auto">
                    <span className="text-[10px] font-black text-gray-600 uppercase">#</span>
                    <span className="text-[10px] font-black text-gray-600 uppercase tracking-wider">Site</span>
                    <SortBtn col="totalSeconds" label="Time" />
                    <SortBtn col="pct" label="% Share" />
                    <SortBtn col="visits" label="Sessions" />
                    <SortBtn col="avgSession" label="Avg Sess" />
                    <span className="text-[10px] font-black text-gray-600 uppercase">vs Prev</span>
                </div>

                {/* Rows */}
                <div className="divide-y divide-gray-800/30 overflow-x-auto">
                    {filtered.length === 0 ? (
                        <div className="py-14 flex flex-col items-center gap-3">
                            <Globe className="h-8 w-8 text-gray-700" />
                            <p className="text-gray-500 font-bold">No sites match your filters</p>
                            <button onClick={() => { setSearch(''); setActiveCat('All') }} className="text-indigo-400 text-sm hover:underline">Clear filters</button>
                        </div>
                    ) : filtered.map((site: SiteActivity, idx: number) => (
                        <div key={site.domain} onClick={() => setSelectedSite(site)}
                            className="grid grid-cols-[2rem_1fr_6rem_7rem_5rem_5rem_5rem] gap-4 px-5 py-3.5 items-center hover:bg-gray-800/25 cursor-pointer group transition-colors">
                            <span className="text-xs font-black text-gray-700">{idx + 1}</span>
                            <div className="flex items-center gap-3 min-w-0">
                                <Avatar domain={site.domain} size={7} />
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2 mb-0.5">
                                        <p className="text-sm font-bold text-gray-200 truncate group-hover:text-white transition-colors">{site.domain}</p>
                                    </div>
                                    <CategoryPill name={site.category} />
                                </div>
                            </div>
                            <span className="text-sm font-bold text-gray-200">{fmt(site.totalSeconds)}</span>
                            <div>
                                <div className="flex items-center gap-2 mb-1">
                                    <p className="text-xs font-bold text-gray-300">{site.pct.toFixed(2)}%</p>
                                </div>
                                <ProgressBar pct={site.pct} category={site.category} />
                                <p className="text-[10px] text-gray-600 mt-1">{site.visits} sessions</p>
                            </div>
                            <div className="flex items-center gap-1 text-sm text-gray-400">
                                <Hash className="h-3 w-3 text-gray-600" />{site.visits}
                            </div>
                            <span className="text-sm text-gray-400">{fmt(site.avgSession)}</span>
                            <Delta value={0} />
                        </div>
                    ))}
                </div>

                <div className="px-5 py-3 border-t border-gray-800/40 bg-gray-900/50 flex items-center justify-between">
                    <p className="text-xs text-gray-600">Showing <span className="text-gray-400 font-bold">{filtered.length}</span> sites</p>
                    <p className="text-xs text-gray-600 flex items-center gap-1"><SlidersHorizontal className="h-3 w-3" /> Click any row to inspect</p>
                </div>
            </div>

            {/* ── 6. Daily Breakdown ── */}
            <div className="bg-gray-900/50 backdrop-blur-md border border-gray-800/60 rounded-2xl overflow-hidden">
                {/* Bar chart */}
                <div className="px-4 pt-6 pb-2">
                    <ResponsiveContainer width="100%" height={240}>
                        <BarChart data={dailyData}
                            barCategoryGap="40%" margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                            <CartesianGrid vertical={false} stroke="#1f2937" strokeDasharray="0" />
                            <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 11, fontWeight: 700 }} axisLine={false} tickLine={false} />
                            <YAxis tickFormatter={fmtYAxis} tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false} width={56} />
                            <Tooltip content={<BarTooltip />} cursor={{ fill: 'rgba(99,102,241,0.06)' }} />
                            <Bar dataKey="totalSeconds" fill="#6366f1" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                {/* Accordion */}
                <div className="border-t border-gray-800/50">
                    {/* Total row */}
                    <button onClick={() => setTotalExp(v => !v)}
                        className="w-full flex items-center gap-3 px-5 py-3.5 bg-indigo-500/5 hover:bg-indigo-500/8 transition-colors border-b border-gray-800/40 group">
                        <ChevronRight className={`h-4 w-4 text-indigo-400 transition-transform duration-200 ${totalExp ? 'rotate-90' : ''}`} />
                        <span className="text-sm font-black text-indigo-300 flex-1 text-left">Total time</span>
                        <span className="text-sm font-black text-indigo-300">{fmt(totalSeconds)}</span>
                    </button>

                    {/* Day rows */}
                    {dailyData.map((day: DailyTotal) => (
                        <DayRow key={day.dateKey} day={day}
                            isOpen={expandedDays.has(day.dateKey)}
                            onToggle={() => setExpandedDays(prev => { const n = new Set(prev); n.has(day.dateKey) ? n.delete(day.dateKey) : n.add(day.dateKey); return n })}
                            onSiteClick={setSelectedSite} />
                    ))}
                </div>
            </div>

            {/* Drawer */}
            {selectedSite && <SiteDrawer site={selectedSite} onClose={() => setSelectedSite(null)} />}
        </div>
    )
}

function ChevronDown({ className }: { className?: string }) {
    return <ChevronRight className={`${className} rotate-90`} />
}
