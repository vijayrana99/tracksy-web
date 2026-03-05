'use client'

import { useState, useMemo, useEffect } from 'react'
import {
    Target, Plus, Flame, CheckCircle, XCircle, Clock, TrendingUp,
    TrendingDown, ChevronRight, AlertTriangle, BarChart2, Layers,
    Calendar, Hash, Zap, ArrowUp, ArrowDown, Minus, Shield,
    Ban, Bell, Edit2, Trash2, ToggleLeft, ToggleRight, Star
} from 'lucide-react'
import {
    BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
    CartesianGrid, LineChart, Line, ReferenceLine
} from 'recharts'
import { formatDuration } from '@/lib/utils/time'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt(sec: number) {
    if (!sec || sec <= 0) return '0m'
    return formatDuration(sec)
}

function domainColor(domain: string | null) {
    const p = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#34d399', '#3b82f6', '#ef4444', '#14b8a6', '#f97316', '#a855f7']
    let h = 0; for (const c of (domain || '')) h = c.charCodeAt(0) + ((h << 5) - h)
    return p[Math.abs(h) % p.length]
}

// ─── Types ──────────────────────────────────────────────────────────────────

interface Goal {
    id: string;
    label: string;
    type: 'limit' | 'target' | 'ratio' | 'streak' | 'reduction';
    periodType: 'daily' | 'weekly' | 'monthly';
    domain: string | null;
    category: string | null;
    targetValue: number;
    currentValue: number;
    unit: 'seconds' | 'percentage' | 'days' | 'count';
    streak: number;
    longestStreak?: number;
    history: { date: string, value: number, met: boolean }[];
}

interface Restriction {
    domain: string;
    todaySeconds: number;
    limitSeconds: number;
    history: number[];
}

interface BlocklistItem {
    domain: string;
    blockedSince: string;
}

interface GoalsData {
    goals: Goal[];
    restrictions: Restriction[];
    blocklist: BlocklistItem[];
}

function goalStatus(goal: Goal) {
    const { type, currentValue, targetValue } = goal
    if (type === 'limit') return currentValue <= targetValue ? 'on_track' : 'failed'
    if (type === 'target') return currentValue >= targetValue ? 'achieved' : currentValue >= targetValue * 0.75 ? 'on_track' : 'at_risk'
    if (type === 'ratio') return currentValue <= targetValue ? 'on_track' : 'failed'
    if (type === 'streak') return goal.streak >= 5 ? 'on_track' : goal.streak >= 2 ? 'at_risk' : 'failed'
    if (type === 'reduction') return currentValue <= (100 - targetValue) ? 'achieved' : currentValue <= (100 - targetValue) + 15 ? 'on_track' : 'at_risk'
    return 'on_track'
}

function goalProgress(goal: Goal) {
    const { type, currentValue, targetValue } = goal
    if (type === 'limit') return Math.max(0, Math.min(100, (1 - currentValue / targetValue) * 100))
    if (type === 'target') return Math.min(100, (currentValue / targetValue) * 100)
    if (type === 'ratio') return Math.max(0, Math.min(100, (1 - currentValue / targetValue) * 100))
    if (type === 'streak') return Math.min(100, (goal.streak / targetValue) * 100)
    if (type === 'reduction') return Math.min(100, ((100 - currentValue) / (targetValue)) * 100)
    return 50
}

function goalDisplayValue(goal: Goal) {
    const { type, currentValue, targetValue, unit } = goal
    if (unit === 'seconds') return `${fmt(currentValue)} / ${fmt(targetValue)}`
    if (unit === 'percentage') return `${currentValue}% / ${targetValue}%`
    if (unit === 'days') return `${goal.streak} day streak`
    return `${currentValue} / ${targetValue}`
}

const STATUS_META: Record<string, { label: string, color: string, bg: string, dot: string, icon: any }> = {
    on_track: { label: 'On Track', color: 'text-emerald-400', bg: 'bg-emerald-500/15', dot: 'bg-emerald-500', icon: CheckCircle },
    at_risk: { label: 'At Risk', color: 'text-amber-400', bg: 'bg-amber-500/15', dot: 'bg-amber-500', icon: AlertTriangle },
    failed: { label: 'Failed', color: 'text-red-400', bg: 'bg-red-500/15', dot: 'bg-red-500', icon: XCircle },
    achieved: { label: 'Achieved', color: 'text-indigo-400', bg: 'bg-indigo-500/15', dot: 'bg-indigo-500', icon: Star },
}

const TYPE_META: Record<string, { label: string, icon: any, color: string, bg: string }> = {
    limit: { label: 'Limit', icon: Clock, color: 'text-red-400', bg: 'bg-red-500/10' },
    target: { label: 'Target', icon: Target, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    ratio: { label: 'Ratio', icon: Layers, color: 'text-violet-400', bg: 'bg-violet-500/10' },
    streak: { label: 'Streak', icon: Flame, color: 'text-amber-400', bg: 'bg-amber-500/10' },
    reduction: { label: 'Reduction', icon: TrendingDown, color: 'text-indigo-400', bg: 'bg-indigo-500/10' },
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function Avatar({ domain, size = 7 }: { domain: string | null, size?: number }) {
    const bg = domainColor(domain)
    const sz = { 6: 'size-6 text-[10px]', 7: 'size-7 text-[11px]', 8: 'size-8 text-xs', 9: 'size-9 text-sm' }[size] || 'size-7 text-[11px]'
    return (
        <div className={`${sz} rounded-lg flex items-center justify-center text-white font-black flex-shrink-0`} style={{ background: bg }}>
            {(domain || '?').charAt(0).toUpperCase()}
        </div>
    )
}

function ProgressBar({ pct, status, height = '1.5' }: { pct: number, status: string, height?: string }) {
    const color = status === 'achieved' ? '#6366f1' : status === 'on_track' ? '#34d399' : status === 'at_risk' ? '#f59e0b' : '#ef4444'
    return (
        <div className={`w-full bg-gray-800 rounded-full overflow-hidden`} style={{ height: `${height}px` }}>
            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(pct, 100)}%`, background: color }} />
        </div>
    )
}

function StreakCalendar({ history, color }: { history: any[], color: string }) {
    return (
        <div className="flex gap-1">
            {history.map((d, i) => (
                <div key={i} className={`flex-1 flex flex-col items-center gap-0.5`}>
                    <div className={`w-full rounded-sm h-5 flex items-center justify-center`}
                        style={{ background: d.met ? color : '#1f2937', opacity: d.met ? 0.85 : 1 }}>
                        {d.met
                            ? <CheckCircle className="h-2.5 w-2.5 text-white/80" />
                            : <XCircle className="h-2.5 w-2.5 text-gray-700" />}
                    </div>
                    <span className="text-[8px] text-gray-700 font-bold">{d.date.split(' ')[1] || d.date}</span>
                </div>
            ))}
        </div>
    )
}

// ─── Goal History Line Chart ──────────────────────────────────────────────────

function GoalHistoryChart({ goal }: { goal: Goal }) {
    const { type, targetValue, history, unit } = goal
    const color = domainColor(goal.domain || goal.category)
    const isLimit = type === 'limit' || type === 'ratio'

    const CustomTooltip = ({ active, payload, label }: any) => {
        if (!active || !payload?.length) return null
        const val = payload[0].value
        const met = isLimit ? val <= targetValue : val >= targetValue
        return (
            <div className="bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 shadow-xl text-xs">
                <p className="text-gray-400 mb-1">{label}</p>
                <p className="text-white font-black">{unit === 'seconds' ? fmt(val) : `${val}${unit === 'percentage' ? '%' : ''}`}</p>
                <p className={met ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>{met ? '✓ Met' : '✗ Missed'}</p>
            </div>
        )
    }

    return (
        <ResponsiveContainer width="100%" height={80}>
            <LineChart data={history} margin={{ top: 4, right: 4, left: -30, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#1f2937" />
                <XAxis dataKey="date" tick={{ fill: '#4b5563', fontSize: 9, fontWeight: 700 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#4b5563', fontSize: 9 }} axisLine={false} tickLine={false} />
                <ReferenceLine y={targetValue} stroke={isLimit ? '#ef4444' : '#34d399'} strokeDasharray="4 3" strokeWidth={1.5} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2} dot={{ r: 3, fill: color }} activeDot={{ r: 4 }} />
            </LineChart>
        </ResponsiveContainer>
    )
}

// ─── Goal Card ────────────────────────────────────────────────────────────────

function GoalCard({ goal, expanded, onToggle }: { goal: Goal, expanded: boolean, onToggle: () => void }) {
    const status = goalStatus(goal)
    const progress = goalProgress(goal)
    const sm = STATUS_META[status]
    const tm = TYPE_META[goal.type]
    const TypeIcon = tm.icon
    const StatusIcon = sm.icon
    const color = domainColor(goal.domain || goal.category)

    return (
        <div className={`bg-gray-900/50 border rounded-2xl overflow-hidden transition-all duration-200 cursor-pointer
      ${expanded ? 'border-gray-700/80 shadow-lg' : 'border-gray-800/60 hover:border-gray-700/60'}`}
            onClick={onToggle}>

            {/* Header */}
            <div className="px-5 py-4 flex items-start gap-4">
                {/* Type icon */}
                <div className={`size-10 rounded-xl ${tm.bg} flex items-center justify-center flex-shrink-0`}>
                    <TypeIcon className={`h-5 w-5 ${tm.color}`} />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                        <p className="text-sm font-black text-white leading-snug">{goal.label}</p>
                        <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold flex-shrink-0 ${sm.bg} ${sm.color}`}>
                            <StatusIcon className="h-3 w-3" />
                            {sm.label}
                        </div>
                    </div>

                    <div className="flex items-center gap-3 mb-3">
                        {goal.domain && <Avatar domain={goal.domain} size={6} />}
                        <span className="text-xs text-gray-500">{goal.domain || goal.category}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${tm.bg} ${tm.color}`}>{tm.label}</span>
                        <span className="text-[10px] font-bold text-gray-600 capitalize">{goal.periodType}</span>
                    </div>

                    {/* Progress */}
                    <ProgressBar pct={progress} status={status} height="2" />

                    <div className="flex items-center justify-between mt-2">
                        <span className="text-xs font-bold text-gray-300">{goalDisplayValue(goal)}</span>
                        {goal.streak > 0 && (
                            <span className="text-[10px] font-bold text-amber-400 flex items-center gap-1">
                                <Flame className="h-3 w-3" />{goal.streak}d streak
                            </span>
                        )}
                    </div>
                </div>

                <ChevronRight className={`h-4 w-4 text-gray-600 flex-shrink-0 mt-1 transition-transform duration-200 ${expanded ? 'rotate-90' : ''}`} />
            </div>

            {/* Expanded detail */}
            {expanded && (
                <div className="border-t border-gray-800/60 px-5 py-4 space-y-4 bg-gray-950/30">

                    {/* History chart */}
                    <div>
                        <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest mb-2">7-day history</p>
                        <GoalHistoryChart goal={goal} />
                    </div>

                    {/* Streak calendar */}
                    <div>
                        <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest mb-2">Daily hit/miss</p>
                        <StreakCalendar history={goal.history || []} color={color} />
                    </div>

                    {/* Streak stats (streak goals) */}
                    {goal.type === 'streak' && (
                        <div className="grid grid-cols-2 gap-3">
                            <div className="bg-gray-800/40 rounded-xl px-4 py-3 border border-gray-700/30">
                                <p className="text-[10px] font-bold text-gray-500 uppercase mb-1">Current Streak</p>
                                <p className="text-xl font-black text-amber-400">{goal.streak} days 🔥</p>
                            </div>
                            <div className="bg-gray-800/40 rounded-xl px-4 py-3 border border-gray-700/30">
                                <p className="text-[10px] font-bold text-gray-500 uppercase mb-1">Longest Ever</p>
                                <p className="text-xl font-black text-gray-200">{goal.longestStreak || 0} days</p>
                            </div>
                        </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center gap-2 pt-1" onClick={e => e.stopPropagation()}>
                        <button className="flex items-center gap-1.5 text-[10px] font-black text-gray-500 bg-gray-800 hover:bg-gray-700 px-3 py-1.5 rounded-lg transition-colors">
                            <Edit2 className="h-3 w-3" /> Edit
                        </button>
                        <button className="flex items-center gap-1.5 text-[10px] font-black text-gray-600 hover:text-red-400 bg-gray-800 hover:bg-red-500/10 px-3 py-1.5 rounded-lg transition-colors ml-auto">
                            <Trash2 className="h-3 w-3" /> Delete
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}

// ─── Restriction Row ──────────────────────────────────────────────────────────

function RestrictionRow({ r }: { r: Restriction }) {
    const pct = Math.min((r.todaySeconds / r.limitSeconds) * 100, 100)
    const over = r.todaySeconds > r.limitSeconds
    const color = over ? '#ef4444' : pct > 80 ? '#f59e0b' : '#34d399'
    const status = over ? 'Exceeded' : pct > 80 ? 'Near limit' : 'On track'

    const MiniBar = () => (
        <div className="w-24 bg-gray-800 h-1.5 rounded-full overflow-hidden">
            <div className="h-full rounded-full" style={{ width: `${Math.min(pct, 100)}%`, background: color }} />
        </div>
    )

    return (
        <div className="flex items-center gap-4 px-5 py-3.5 border-b border-gray-800/40 last:border-0 hover:bg-gray-800/20 transition-colors">
            <Avatar domain={r.domain} size={7} />
            <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-gray-200">{r.domain}</p>
                <div className="flex items-center gap-3 mt-1">
                    <MiniBar />
                    <span className="text-xs text-gray-500">{fmt(r.todaySeconds)} / {fmt(r.limitSeconds)}</span>
                </div>
            </div>
            {/* Mini sparkline */}
            <div className="w-16 h-8 flex items-end gap-0.5">
                {r.history.map((v: number, i: number) => {
                    const max = Math.max(...r.history, r.limitSeconds)
                    const h = Math.max((v / max) * 28, 2)
                    const c = v > r.limitSeconds ? '#ef4444' : '#34d399'
                    return <div key={i} className="flex-1 rounded-sm" style={{ height: `${h}px`, background: c, opacity: 0.5 + ((i + 1) / r.history.length) * 0.5 }} />
                })}
            </div>
            <span className={`text-[10px] font-black px-2 py-1 rounded-full whitespace-nowrap
        ${over ? 'bg-red-500/15 text-red-400' : pct > 80 ? 'bg-amber-500/15 text-amber-400' : 'bg-emerald-500/15 text-emerald-400'}`}>
                {status}
            </span>
        </div>
    )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function GoalsTab() {
    const [data, setData] = useState<GoalsData | null>(null)
    const [loading, setLoading] = useState(true)
    const [expandedGoal, setExpandedGoal] = useState<string | null>(null)
    const [showAddModal, setShowAddModal] = useState(false)
    const [filterType, setFilterType] = useState('all')
    const [filterStatus, setFilterStatus] = useState('all')

    useEffect(() => {
        const from = new Date(); from.setDate(from.getDate() - 7);
        const to = new Date();
        fetch(`/api/stats/goals?from=${from.toISOString()}&to=${to.toISOString()}`)
            .then(res => res.json())
            .then(d => { setData(d); setLoading(false); })
            .catch(err => { console.error(err); setLoading(false); });
    }, [])

    const statusCounts = useMemo(() => {
        if (!data) return { on_track: 0, at_risk: 0, failed: 0, achieved: 0 }
        const counts = { on_track: 0, at_risk: 0, failed: 0, achieved: 0 }
        data.goals.forEach((g: Goal) => { const s = goalStatus(g) as keyof typeof counts; counts[s]++ })
        return counts
    }, [data])

    const filtered = useMemo(() => {
        if (!data) return []
        return data.goals.filter((g: Goal) => {
            const matchType = filterType === 'all' || g.type === filterType
            const matchStatus = filterStatus === 'all' || goalStatus(g) === filterStatus
            return matchType && matchStatus
        })
    }, [data, filterType, filterStatus])

    if (loading) return <div className="py-20 text-center text-gray-500 font-bold">Loading goals intelligence...</div>
    if (!data) return <div className="py-20 text-center text-red-500 font-bold">Failed to load goals.</div>

    const overallProgress = data.goals.length > 0
        ? Math.round((statusCounts.on_track + statusCounts.achieved) / data.goals.length * 100)
        : 0

    return (
        <div className="space-y-6">

            {/* ── 1. Summary Strip ── */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                    { label: 'On Track', value: statusCounts.on_track, color: 'text-emerald-400', bg: 'bg-emerald-500/8', border: 'border-emerald-500/20', icon: CheckCircle },
                    { label: 'At Risk', value: statusCounts.at_risk, color: 'text-amber-400', bg: 'bg-amber-500/8', border: 'border-amber-500/20', icon: AlertTriangle },
                    { label: 'Failed', value: statusCounts.failed, color: 'text-red-400', bg: 'bg-red-500/8', border: 'border-red-500/20', icon: XCircle },
                    { label: 'Achieved', value: statusCounts.achieved, color: 'text-indigo-400', bg: 'bg-indigo-500/8', border: 'border-indigo-500/20', icon: Star },
                ].map(({ label, value, color, bg, border, icon: Icon }) => (
                    <button key={label} onClick={() => setFilterStatus(filterStatus === label.toLowerCase().replace(' ', '_') ? 'all' : label.toLowerCase().replace(' ', '_'))}
                        className={`${bg} border ${border} rounded-2xl p-5 text-left transition-all hover:scale-[1.01]
              ${filterStatus === label.toLowerCase().replace(' ', '_') ? 'ring-1 ring-inset ring-current' : ''}`}>
                        <div className="flex items-center justify-between mb-3">
                            <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">{label}</p>
                            <Icon className={`h-4 w-4 ${color}`} />
                        </div>
                        <p className={`text-3xl font-black ${color}`}>{value}</p>
                        <p className="text-[10px] text-gray-600 mt-1">of {data.goals.length} goals</p>
                    </button>
                ))}
            </div>

            {/* ── 2. Overall Progress Bar ── */}
            <div className="bg-gray-900/50 border border-gray-800/60 rounded-2xl px-6 py-4">
                <div className="flex items-center justify-between mb-3">
                    <div>
                        <p className="text-sm font-black text-white">Overall Goal Health</p>
                        <p className="text-xs text-gray-500 mt-0.5">{statusCounts.on_track + statusCounts.achieved} of {data.goals.length} goals on track or achieved</p>
                    </div>
                    <span className={`text-2xl font-black ${overallProgress >= 75 ? 'text-emerald-400' : overallProgress >= 50 ? 'text-amber-400' : 'text-red-400'}`}>
                        {overallProgress}%
                    </span>
                </div>
                <div className="w-full bg-gray-800 h-2.5 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-700 bg-emerald-500"
                        style={{ width: `${overallProgress}%` }} />
                </div>
                <div className="flex gap-6 mt-3">
                    {[
                        { color: 'bg-emerald-500', label: 'On Track + Achieved' },
                        { color: 'bg-amber-500', label: 'At Risk' },
                        { color: 'bg-red-500', label: 'Failed' },
                    ].map(({ color, label }) => (
                        <div key={label} className="flex items-center gap-1.5">
                            <span className={`h-2 w-2 rounded-full ${color}`} />
                            <span className="text-[10px] text-gray-500 font-bold">{label}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* ── 3. Goals List ── */}
            <div>
                {/* Toolbar */}
                <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
                    <div className="flex items-center gap-2 flex-wrap">
                        {/* Type filter */}
                        <div className="flex gap-1.5">
                            {['all', 'limit', 'target', 'ratio', 'streak', 'reduction'].map(t => {
                                const meta = t === 'all' ? null : TYPE_META[t]
                                return (
                                    <button key={t} onClick={() => setFilterType(t)}
                                        className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all capitalize
                      ${filterType === t
                                                ? t === 'all' ? 'bg-indigo-600 text-white' : `${meta?.bg} ${meta?.color} ring-1 ring-inset ring-current`
                                                : 'bg-gray-800/60 text-gray-600 hover:text-gray-400 hover:bg-gray-800'}`}>
                                        {t}
                                    </button>
                                )
                            })}
                        </div>
                    </div>
                    <button onClick={() => setShowAddModal(true)}
                        className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black px-4 py-2 rounded-xl transition-colors shadow-lg shadow-indigo-500/20">
                        <Plus className="h-3.5 w-3.5" /> New Goal
                    </button>
                </div>

                {/* Goal cards */}
                <div className="space-y-3">
                    {filtered.length === 0 ? (
                        <div className="py-14 flex flex-col items-center gap-3 bg-gray-900/30 border border-gray-800/40 rounded-2xl">
                            <Target className="h-8 w-8 text-gray-700" />
                            <p className="text-gray-500 font-bold">No goals match your filters</p>
                            <button onClick={() => { setFilterType('all'); setFilterStatus('all') }}
                                className="text-indigo-400 text-sm hover:underline">Clear filters</button>
                        </div>
                    ) : (
                        filtered.map((goal: any) => (
                            <GoalCard key={goal.id} goal={goal}
                                expanded={expandedGoal === goal.id}
                                onToggle={() => setExpandedGoal(expandedGoal === goal.id ? null : goal.id)} />
                        ))
                    )}
                </div>
            </div>

            {/* ── 4. Active Restrictions (extension data) ── */}
            <div className="bg-gray-900/50 border border-gray-800/60 rounded-2xl overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-800/50 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Shield className="h-4 w-4 text-indigo-400" />
                        <p className="text-sm font-black text-white">Active Time Restrictions</p>
                        <span className="text-[10px] font-bold text-gray-600 ml-1">— synced from extension</span>
                    </div>
                    <span className="text-[10px] font-bold text-gray-500 bg-gray-800 px-2.5 py-1 rounded-full">
                        {data.restrictions.length} domains
                    </span>
                </div>

                <div className="grid grid-cols-[1fr_auto_auto_auto] gap-4 px-5 py-2.5 border-b border-gray-800/40 bg-gray-900/40">
                    <span className="text-[10px] font-black text-gray-600 uppercase tracking-wider">Domain</span>
                    <span className="text-[10px] font-black text-gray-600 uppercase tracking-wider">7-day</span>
                    <span className="text-[10px] font-black text-gray-600 uppercase tracking-wider">Usage</span>
                    <span className="text-[10px] font-black text-gray-600 uppercase tracking-wider">Status</span>
                </div>

                <div className="divide-y divide-gray-800/30">
                    {data.restrictions.map((r: Restriction) => <RestrictionRow key={r.domain} r={r} />)}
                </div>

                <div className="px-5 py-3 border-t border-gray-800/40 bg-gray-900/40">
                    <p className="text-[10px] text-gray-600">Limits are enforced by the Tracksy extension. Manage them in <span className="text-indigo-400 cursor-pointer hover:underline">Settings</span>.</p>
                </div>
            </div>

            {/* ── 5. Blocked Sites ── */}
            <div className="bg-gray-900/50 border border-gray-800/60 rounded-2xl overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-800/50 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Ban className="h-4 w-4 text-red-400" />
                        <p className="text-sm font-black text-white">Blocked Sites</p>
                    </div>
                    <span className="text-[10px] font-bold text-red-400 bg-red-500/10 px-2.5 py-1 rounded-full">
                        {data.blocklist.length} blocked
                    </span>
                </div>
                <div className="divide-y divide-gray-800/30">
                    {data.blocklist.map((b: BlocklistItem) => (
                        <div key={b.domain} className="flex items-center gap-4 px-5 py-3.5 hover:bg-gray-800/20 transition-colors">
                            <div className="size-7 rounded-lg bg-red-500/10 flex items-center justify-center flex-shrink-0">
                                <Ban className="h-3.5 w-3.5 text-red-500" />
                            </div>
                            <div className="flex-1">
                                <p className="text-sm font-bold text-gray-300 line-through decoration-red-500/60">{b.domain}</p>
                                <p className="text-[10px] text-gray-600 mt-0.5">Blocked since {b.blockedSince}</p>
                            </div>
                            <span className="text-[10px] font-black text-red-400 bg-red-500/10 px-2 py-1 rounded-md">Blocked</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Add Goal Modal (Simple UI) */}
            {showAddModal && (
                <>
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40" onClick={() => setShowAddModal(false)} />
                    <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-gray-900 border border-gray-700 rounded-2xl z-50 shadow-2xl p-6">
                        <div className="flex items-center justify-between mb-6">
                            <p className="text-base font-black text-white">New Goal</p>
                            <button onClick={() => setShowAddModal(false)} className="size-8 rounded-lg bg-gray-800 hover:bg-gray-700 flex items-center justify-center text-gray-400 transition-colors">
                                <XCircle className="h-4 w-4" />
                            </button>
                        </div>
                        <div className="space-y-4">
                            <p className="text-xs text-gray-400">Full goal creation integration with the backend will be available in the next update. For now, you can manage them in the dashboard settings.</p>
                            <button onClick={() => setShowAddModal(false)} className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-black py-3 rounded-xl transition-colors mt-2">
                                Close
                            </button>
                        </div>
                    </div>
                </>
            )}
        </div>
    )
}
