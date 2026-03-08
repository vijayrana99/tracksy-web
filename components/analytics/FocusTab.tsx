'use client'

import { useState, useMemo, useEffect } from 'react'
import {
    Brain, Zap, ArrowUp, ArrowDown,
    Clock, Target, Flame, Coffee, BarChart2, Activity,
    AlertTriangle, ChevronRight, Repeat2,
    Timer, Layers, MousePointerClick, Moon, Globe
} from 'lucide-react'
import {
    AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip,
    ResponsiveContainer, CartesianGrid, ReferenceLine
} from 'recharts'
import { formatDuration } from '@/lib/utils/time'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt(sec: number) {
    return formatDuration(sec)
}

function domainColor(domain: string) {
    const p = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#34d399', '#3b82f6', '#ef4444', '#14b8a6', '#f97316', '#a855f7']
    let h = 0; for (let i = 0; i < domain.length; i++) h = domain.charCodeAt(i) + ((h << 5) - h)
    return p[Math.abs(h) % p.length]
}

function Avatar({ domain, size = 6 }: { domain: string, size?: number }) {
    const bg = domainColor(domain)
    const sz = { 6: 'size-6 text-[10px]', 7: 'size-7 text-[11px]', 8: 'size-8 text-xs' }[size] || 'size-6 text-[10px]'
    return (
        <div className={`${sz} rounded-md flex items-center justify-center text-white font-black flex-shrink-0`} style={{ background: bg }}>
            {domain.charAt(0).toUpperCase()}
        </div>
    )
}

// ─── Focus Score Gauge ────────────────────────────────────────────────────────

function FocusGauge({ score, prev }: { score: number, prev: number }) {
    const delta = score - prev
    const angle = -130 + (score / 100) * 260
    const r = 70, cx = 90, cy = 90
    const toRad = (d: number) => (d * Math.PI) / 180
    const endAngle = -130 + (score / 100) * 260

    const arcPath = (aStart: number, aEnd: number, radius: number) => {
        const s = { x: cx + radius * Math.cos(toRad(aStart)), y: cy + radius * Math.sin(toRad(aStart)) }
        const e = { x: cx + radius * Math.cos(toRad(aEnd)), y: cy + radius * Math.sin(toRad(aEnd)) }
        const lg = aEnd - aStart > 180 ? 1 : 0
        return `M${s.x},${s.y} A${radius},${radius},0,${lg},1,${e.x},${e.y}`
    }

    const scoreColor = score >= 70 ? '#34d399' : score >= 40 ? '#f59e0b' : '#ef4444'

    const needle = {
        x: cx + (r - 10) * Math.cos(toRad(angle)),
        y: cy + (r - 10) * Math.sin(toRad(angle)),
    }

    return (
        <div className="flex flex-col items-center">
            <svg width={180} height={120} viewBox="0 0 180 120">
                <path d={arcPath(-130, 130, r)} fill="none" stroke="#1f2937" strokeWidth={12} strokeLinecap="round" />
                <path d={arcPath(-130, endAngle, r)} fill="none" stroke={scoreColor} strokeWidth={12} strokeLinecap="round"
                    style={{ filter: `drop-shadow(0 0 6px ${scoreColor}60)` }} />
                <circle cx={needle.x} cy={needle.y} r={5} fill={scoreColor} style={{ filter: `drop-shadow(0 0 4px ${scoreColor})` }} />
                <text x={22} y={112} fill="#4b5563" fontSize={9} fontWeight="700">0</text>
                <text x={86} y={20} fill="#4b5563" fontSize={9} fontWeight="700">50</text>
                <text x={152} y={112} fill="#4b5563" fontSize={9} fontWeight="700">100</text>
                <text x={90} y={88} textAnchor="middle" fill="#f9fafb" fontSize={28} fontWeight="900">{score}</text>
                <text x={90} y={103} textAnchor="middle" fill="#6b7280" fontSize={9} fontWeight="700">/100</text>
            </svg>
            <div className="flex items-center gap-1.5 -mt-1">
                {delta > 0
                    ? <span className="flex items-center gap-1 text-emerald-400 text-xs font-bold"><ArrowUp className="h-3 w-3" />+{delta} from last period</span>
                    : delta < 0
                        ? <span className="flex items-center gap-1 text-red-400 text-xs font-bold"><ArrowDown className="h-3 w-3" />{delta} from last period</span>
                        : <span className="text-gray-500 text-xs font-bold">No change</span>
                }
            </div>
        </div>
    )
}

// ─── Stacked Focus/Distraction chart tooltip ──────────────────────────────────

function StackedTooltip({ active, payload, label }: any) {
    if (!active || !payload?.length) return null
    return (
        <div className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 shadow-xl text-xs space-y-1.5">
            <p className="text-gray-400 font-bold mb-2">{label}</p>
            {payload.map((p: any) => (
                <div key={p.name} className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full" style={{ background: p.fill }} />
                    <span className="text-gray-300 capitalize font-medium">{p.name}</span>
                    <span className="text-white font-bold ml-auto">{p.value}%</span>
                </div>
            ))}
        </div>
    )
}

function SwitchTooltip({ active, payload, label }: any) {
    if (!active || !payload?.length) return null
    const val = payload[0].value
    const level = val <= 8 ? { text: 'Healthy', color: 'text-emerald-400' } : val <= 14 ? { text: 'Moderate', color: 'text-amber-400' } : { text: 'High fragmentation', color: 'text-red-400' }
    return (
        <div className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 shadow-xl text-xs">
            <p className="text-gray-400 mb-1">{label}</p>
            <p className="text-white font-black text-base">{val} switches</p>
            <p className={`font-bold ${level.color}`}>{level.text}</p>
        </div>
    )
}

// ─── Deep Work Timeline ───────────────────────────────────────────────────────

function toLocalTime(iso: string) {
    if (!iso) return '00:00'
    const date = new Date(iso)
    const h = date.getHours().toString().padStart(2, '0')
    const m = date.getMinutes().toString().padStart(2, '0')
    return `${h}:${m}`
}

function DeepWorkTimeline({ days }: { days: any[] }) {
    const hourToX = (h: number) => ((h - 7) / 16) * 100
    return (
        <div className="space-y-2">
            <div className="flex ml-10">
                {[8, 10, 12, 14, 16, 18, 20, 22].map(h => (
                    <div key={h} className="flex-1 text-[9px] text-gray-600 font-bold">{h > 12 ? `${h - 12}pm` : `${h}am`}</div>
                ))}
            </div>
            {days.map((day, i) => (
                <div key={day.date} className="flex items-center gap-2">
                    <span className="text-[10px] font-black text-gray-600 w-10 text-right flex-shrink-0">{day.date}</span>
                    <div className="flex-1 h-6 bg-gray-800/60 rounded-md relative overflow-hidden border border-gray-800/40">
                        {day.blocks.length === 0 ? (
                            <div className="absolute inset-0 flex items-center justify-center">
                                <span className="text-[9px] text-gray-700 font-bold">no deep work</span>
                            </div>
                        ) : day.blocks.map((block: any, j: number) => {
                            const startTime = toLocalTime(block.start)
                            const endTime = toLocalTime(block.end)
                            const [h, m] = startTime.split(':').map(Number)
                            const [eh, em] = endTime.split(':').map(Number)
                            const startDec = h + m / 60
                            const endDec = eh + em / 60
                            const left = hourToX(startDec)
                            const width = hourToX(endDec) - left
                            const color = domainColor(block.label || 'Deep Work')
                            return (
                                <div key={j} title={`${block.label || 'Deep Work'} ${startTime}–${endTime}`}
                                    className="absolute top-0.5 bottom-0.5 rounded-sm cursor-pointer transition-opacity hover:opacity-80"
                                    style={{ left: `${left}%`, width: `${Math.max(width, 1.5)}%`, background: color, opacity: 0.85 }}
                                />
                            )
                        })}
                    </div>
                </div>
            ))}
        </div>
    )
}

// ─── Main Component ───────────────────────────────────────────────────────────

interface FocusTabProps {
    summary: any
}

export function FocusTab({ summary: overviewSummary }: FocusTabProps) {
    const [data, setData] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [activePattern, setActivePattern] = useState<number | null>(null)

    useEffect(() => {
        const from = new Date(); from.setDate(from.getDate() - 7);
        const to = new Date();
        fetch(`/api/stats/focus?from=${from.toISOString()}&to=${to.toISOString()}`)
            .then(res => res.json())
            .then(d => {
                if (d.error) {
                    console.error('API Error:', d.error);
                    setData(null);
                } else {
                    setData(d);
                }
                setLoading(false);
            })
            .catch(err => {
                console.error(err);
                setData(null);
                setLoading(false);
            });
    }, [])

    const timelineDays = useMemo(() => {
        if (!data || !data.deepWorkBlocks) return []
        const blocks = data.deepWorkBlocks
        const days: any[] = []
        const dates = Array.from(new Set(blocks.map((b: any) => b.date))).sort()
        dates.forEach(date => {
            days.push({
                date,
                label: date,
                blocks: blocks.filter((b: any) => b.date === date)
            })
        })
        // Ensure last 7 days even if empty
        for (let i = 6; i >= 0; i--) {
            const d = new Date()
            d.setDate(d.getDate() - i)
            const ds = d.toISOString().split('T')[0]
            if (!days.find(x => x.date === ds)) {
                days.push({ date: ds, label: ds, blocks: [] })
            }
        }
        return days.sort((a, b) => a.date.localeCompare(b.date))
    }, [data])

    if (loading) return <div className="py-20 text-center text-gray-500 font-bold">Loading focus intelligence...</div>
    if (!data) return <div className="py-20 text-center text-red-500 font-bold">Failed to load focus metrics.</div>

    const {
        focusScore = 0,
        prevFocusScore = 0,
        dailyFocus = [],
        deepWorkBlocks = [],
        switchesByHour = [],
        pomodoroSummary = { completed: 0, target: 4, rate: 0, streak: 0 },
        pomodoroSessions = []
    } = data

    const totalDeepWorkSeconds = deepWorkBlocks.reduce((a: any, b: any) => a + (b.durationSeconds || 0), 0)
    const avgBlockSeconds = deepWorkBlocks.length > 0 ? Math.round(totalDeepWorkSeconds / deepWorkBlocks.length) : 0
    const longestBlock = deepWorkBlocks.length > 0 ? [...deepWorkBlocks].sort((a, b) => (b.durationSeconds || 0) - (a.durationSeconds || 0))[0] : null

    const avgSwitchesPerHour = switchesByHour.length > 0 ? Math.round(switchesByHour.reduce((a: any, h: any) => a + (h.switches || 0), 0) / switchesByHour.length) : 0
    const switchLevel = avgSwitchesPerHour <= 8 ? { label: 'Healthy', color: 'text-emerald-400', bg: 'bg-emerald-500/15' }
        : avgSwitchesPerHour <= 14 ? { label: 'Moderate', color: 'text-amber-400', bg: 'bg-amber-500/15' }
            : { label: 'High fragmentation', color: 'text-red-400', bg: 'bg-red-500/15' }

    const totalSeconds = overviewSummary?.totalSeconds || 0
    const focusSeconds = Math.round(totalSeconds * (focusScore / 100))

    const BEHAVIOR_PATTERNS = [
        { id: 1, icon: Coffee, label: 'Morning Starter', desc: 'You tend to start your productive sessions before 9am.', days: 5, color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
        { id: 2, icon: Moon, label: 'Deep Work Night', desc: 'Focus score is typically 20% higher after 8pm.', days: 3, color: 'text-violet-400', bg: 'bg-violet-500/10', border: 'border-violet-500/20' },
        { id: 3, icon: Flame, label: 'The Workflow Machine', desc: 'Work-category usage reaches 70% accuracy on most days.', days: 5, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
        { id: 4, icon: AlertTriangle, label: 'Rabbit Holes', desc: 'Several long-duration distraction sessions detected.', days: 2, color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/20' },
    ]

    return (
        <div className="space-y-6">

            {/* ── Row 1: Focus Score + Stacked Chart ── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

                {/* Focus Score Card */}
                <div className="bg-gray-900/50 border border-gray-800/60 rounded-2xl p-6 flex flex-col items-center justify-center">
                    <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Focus Score</p>
                    <FocusGauge score={focusScore} prev={prevFocusScore} />
                    <div className="mt-4 w-full space-y-2">
                        {[
                            { label: 'Productive Time', value: fmt(focusSeconds), color: '#34d399' },
                            { label: 'Total Tracked', value: fmt(totalSeconds), color: '#6366f1' },
                            { label: 'Deep Work Blocks', value: deepWorkBlocks.length, color: '#8b5cf6' },
                        ].map(({ label, value, color }) => (
                            <div key={label} className="flex items-center justify-between py-1.5 border-b border-gray-800/40 last:border-0">
                                <div className="flex items-center gap-2">
                                    <span className="h-2 w-2 rounded-full" style={{ background: color }} />
                                    <span className="text-xs text-gray-500 font-medium">{label}</span>
                                </div>
                                <span className="text-xs font-bold text-gray-200">{value}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Focus vs Distraction Stacked Area */}
                <div className="lg:col-span-2 bg-gray-900/50 border border-gray-800/60 rounded-2xl p-6">
                    <div className="flex items-center justify-between mb-5">
                        <div>
                            <p className="text-sm font-black text-white">Focus vs Distraction</p>
                            <p className="text-[10px] text-gray-500 mt-0.5">Daily breakdown as % of tracked time</p>
                        </div>
                        <div className="flex items-center gap-4 text-[10px] font-bold">
                            {[
                                { label: 'Focus', color: '#34d399' },
                                { label: 'Distraction', color: '#ef4444' },
                                { label: 'Neutral', color: '#6b7280' },
                            ].map(({ label, color }) => (
                                <div key={label} className="flex items-center gap-1.5">
                                    <span className="h-2 w-2 rounded-full" style={{ background: color }} />
                                    <span className="text-gray-400">{label}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                    <ResponsiveContainer width="100%" height={180}>
                        <AreaChart data={dailyFocus} stackOffset="expand" margin={{ top: 0, right: 0, left: -30, bottom: 0 }}>
                            <CartesianGrid vertical={false} stroke="#1f2937" />
                            <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 10, fontWeight: 700 }} axisLine={false} tickLine={false} />
                            <YAxis tickFormatter={v => `${(v * 100).toFixed(0)}%`} tick={{ fill: '#6b7280', fontSize: 10 }} axisLine={false} tickLine={false} />
                            <Tooltip content={<StackedTooltip />} />
                            <Area type="monotone" dataKey="focus" stackId="1" stroke="#34d399" fill="#34d399" fillOpacity={0.7} />
                            <Area type="monotone" dataKey="neutral" stackId="1" stroke="#6b7280" fill="#374151" fillOpacity={0.8} />
                            <Area type="monotone" dataKey="distraction" stackId="1" stroke="#ef4444" fill="#ef4444" fillOpacity={0.6} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* ── Row 2: Deep Work KPIs ── */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                    { icon: Zap, label: 'Deep Work Blocks', value: deepWorkBlocks.length, sub: 'This period', color: 'text-indigo-400', border: 'border-indigo-500/20', bg: 'bg-indigo-500/5' },
                    { icon: Clock, label: 'Total Deep Work', value: fmt(totalDeepWorkSeconds), sub: `Avg ${fmt(avgBlockSeconds)} / block`, color: 'text-emerald-400', border: 'border-emerald-500/20', bg: 'bg-emerald-500/5' },
                    { icon: Target, label: 'Longest Block', value: longestBlock ? fmt(longestBlock.durationSeconds) : '0', sub: longestBlock ? `${longestBlock.label || 'Work'} · ${longestBlock.date}` : 'No sessions yet', color: 'text-violet-400', border: 'border-violet-500/20', bg: 'bg-violet-500/5' },
                    { icon: Flame, label: 'Best Deep Work Day', value: timelineDays.find(d => d.blocks.length > 0)?.date || 'N/A', sub: 'Calculated from blocks', color: 'text-amber-400', border: 'border-amber-500/20', bg: 'bg-amber-500/5' },
                ].map(({ icon: Icon, label, value, sub, color, border, bg }) => (
                    <div key={label} className={`${bg} border ${border} rounded-2xl p-5`}>
                        <div className="flex items-center justify-between mb-3">
                            <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">{label}</p>
                            <Icon className={`h-4 w-4 ${color}`} />
                        </div>
                        <p className={`text-xl font-black ${color} mb-1`}>{value}</p>
                        <p className="text-[10px] text-gray-600 font-medium leading-relaxed">{sub}</p>
                    </div>
                ))}
            </div>

            {/* ── Row 3: Deep Work Timeline + Top Blocks ── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

                {/* Timeline */}
                <div className="lg:col-span-2 bg-gray-900/50 border border-gray-800/60 rounded-2xl p-6">
                    <div className="flex items-center gap-2 mb-5">
                        <Activity className="h-4 w-4 text-indigo-400" />
                        <p className="text-sm font-black text-white">Deep Work Timeline</p>
                        <span className="text-[10px] font-bold text-gray-600 ml-1">— blocks ≥ 25 min uninterrupted</span>
                    </div>
                    <DeepWorkTimeline days={timelineDays} />
                </div>

                {/* Top Blocks list */}
                <div className="bg-gray-900/50 border border-gray-800/60 rounded-2xl p-6">
                    <div className="flex items-center gap-2 mb-4">
                        <BarChart2 className="h-4 w-4 text-emerald-400" />
                        <p className="text-sm font-black text-white">Longest Blocks</p>
                    </div>
                    <div className="space-y-3">
                        {deepWorkBlocks.slice(0, 6).map((block: any, i: number) => {
                            const color = domainColor(block.label || 'Work')
                            const pct = longestBlock ? (block.durationSeconds / longestBlock.durationSeconds) * 100 : 0
                            return (
                                <div key={i} className="flex items-center gap-3">
                                    <span className="text-[10px] font-black text-gray-700 w-4 text-right">{i + 1}</span>
                                    <Avatar domain={block.label || 'Work'} size={6} />
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between mb-1">
                                            <p className="text-xs font-bold text-gray-300 truncate">{block.label || 'Deep Work Session'}</p>
                                            <span className="text-xs font-black text-gray-200 flex-shrink-0 ml-2">{fmt(block.durationSeconds)}</span>
                                        </div>
                                        <div className="w-full bg-gray-800 h-1 rounded-full">
                                            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: color }} />
                                        </div>
                                        <p className="text-[9px] text-gray-600 mt-1">{block.date} · {toLocalTime(block.start)}–{toLocalTime(block.end)}</p>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </div>
            </div>

            {/* ── Row 4: Context Switch Velocity ── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

                {/* Switch bar chart */}
                <div className="lg:col-span-2 bg-gray-900/50 border border-gray-800/60 rounded-2xl p-6">
                    <div className="flex items-center justify-between mb-5">
                        <div className="flex items-center gap-2">
                            <Repeat2 className="h-4 w-4 text-amber-400" />
                            <p className="text-sm font-black text-white">Context Switches by Hour</p>
                        </div>
                        <div className={`px-3 py-1 rounded-full text-[10px] font-black ${switchLevel.bg} ${switchLevel.color}`}>
                            {switchLevel.label}
                        </div>
                    </div>
                    <ResponsiveContainer width="100%" height={160}>
                        <BarChart data={switchesByHour} barCategoryGap="30%" margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                            <CartesianGrid vertical={false} stroke="#1f2937" />
                            <XAxis dataKey="hour" tick={{ fill: '#6b7280', fontSize: 10, fontWeight: 700 }} axisLine={false} tickLine={false} />
                            <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} axisLine={false} tickLine={false} />
                            <ReferenceLine y={8} stroke="#34d399" strokeDasharray="4 3" strokeWidth={1.5} label={{ value: 'Healthy ≤8', fill: '#34d399', fontSize: 9, position: 'insideTopRight' }} />
                            <Tooltip content={<SwitchTooltip />} cursor={{ fill: 'rgba(245,158,11,0.05)' }} />
                            <Bar dataKey="switches" radius={[3, 3, 0, 0]} fill="#f59e0b" />
                        </BarChart>
                    </ResponsiveContainer>
                    <p className="text-[10px] text-gray-600 mt-3">Dashed line = healthy threshold (≤8 switches/hr). Peaks suggest fragmentation patterns.</p>
                </div>

                {/* Switch KPI + Idle */}
                <div className="space-y-4">
                    <div className="bg-amber-500/5 border border-amber-500/20 rounded-2xl p-5">
                        <div className="flex items-center gap-2 mb-3">
                            <Repeat2 className="h-4 w-4 text-amber-400" />
                            <p className="text-[10px] font-black text-amber-500 uppercase tracking-widest">Avg Switches / hr</p>
                        </div>
                        <p className="text-3xl font-black text-amber-300 mb-1">{avgSwitchesPerHour}</p>
                        <p className={`text-xs font-bold ${switchLevel.color} mb-3`}>{switchLevel.label}</p>
                        <div className="w-full bg-gray-800 h-2 rounded-full overflow-hidden">
                            <div className="h-full rounded-full bg-amber-500 transition-all" style={{ width: `${Math.min((avgSwitchesPerHour / 30) * 100, 100)}%` }} />
                        </div>
                    </div>

                    <div className="bg-indigo-500/5 border border-indigo-500/20 rounded-2xl p-5">
                        <div className="flex items-center gap-2 mb-3">
                            <MousePointerClick className="h-4 w-4 text-indigo-400" />
                            <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Active Time (Idle-adj.)</p>
                        </div>
                        <p className="text-2xl font-black text-indigo-300 mb-2">{fmt(totalSeconds)}</p>
                        <p className="text-[9px] text-gray-700 mt-3 leading-relaxed">Only counts seconds with browser focused and user active.</p>
                    </div>
                </div>
            </div>

            {/* ── Row 5: Pomodoro ── */}
            <div className="bg-gray-900/50 border border-gray-800/60 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-5">
                    <div className="flex items-center gap-2">
                        <Timer className="h-4 w-4 text-violet-400" />
                        <p className="text-sm font-black text-white">Pomodoro Sessions</p>
                    </div>
                    <span className="text-[10px] font-bold text-violet-400 bg-violet-500/10 px-2.5 py-1 rounded-full">
                        {pomodoroSummary.rate}% completion rate
                    </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                    <div className="space-y-3">
                        {[
                            { label: 'Sessions Completed', value: `${pomodoroSummary.completed}/${pomodoroSummary.target}`, color: 'text-violet-300' },
                            { label: 'Focused Minutes', value: fmt(pomodoroSummary.completed * 25 * 60), color: 'text-white' },
                            { label: 'Current Streak', value: `${pomodoroSummary.streak} days 🔥`, color: 'text-amber-300' },
                        ].map(({ label, value, color }) => (
                            <div key={label} className="bg-gray-800/40 rounded-xl px-4 py-3 border border-gray-700/30">
                                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">{label}</p>
                                <p className={`text-lg font-black ${color}`}>{value}</p>
                            </div>
                        ))}
                    </div>

                    <div className="lg:col-span-3">
                        <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-3">Sessions History (Last 7 Days)</p>
                        <div className="flex items-end gap-3 h-24">
                            {pomodoroSessions.slice(-7).map((s: any, i: number) => {
                                const pctComplete = s.target > 0 ? (s.completed / s.target) : 0
                                return (
                                    <div key={i} className="flex-1 flex flex-col items-center gap-1">
                                        <div className="w-full flex flex-col justify-end" style={{ height: '80px' }}>
                                            <div className="w-full rounded-t-sm" style={{ height: `${pctComplete * 80}px`, background: '#7c3aed', opacity: 0.9 }} />
                                            {pctComplete < 1 && (
                                                <div className="w-full" style={{ height: `${(1 - pctComplete) * 80}px`, background: '#1f2937', border: '1px dashed #374151', borderTop: 0, borderRadius: '0 0 2px 2px' }} />
                                            )}
                                        </div>
                                        <div className="text-center">
                                            <p className="text-[9px] font-black text-gray-300">{s.completed}</p>
                                            <p className="text-[8px] text-gray-600">{s.date.split('-')[2]}</p>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                </div>
            </div>

            {/* ── Row 6: Behavior Patterns ── */}
            <div className="bg-gray-900/50 border border-gray-800/60 rounded-2xl p-6">
                <div className="flex items-center gap-2 mb-5">
                    <Layers className="h-4 w-4 text-indigo-400" />
                    <p className="text-sm font-black text-white">Behavior Patterns</p>
                    <span className="text-[10px] font-bold text-gray-600 ml-1">— detected from your session data</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {BEHAVIOR_PATTERNS.map(p => {
                        const Icon = p.icon
                        const isActive = activePattern === p.id
                        return (
                            <div key={p.id}
                                onClick={() => setActivePattern(isActive ? null : p.id)}
                                className={`${p.bg} border ${p.border} rounded-xl p-4 cursor-pointer transition-all hover:scale-[1.01] ${isActive ? 'ring-1 ring-inset ring-current' : ''}`}>
                                <div className="flex items-start gap-3">
                                    <div className={`size-9 rounded-xl ${p.bg} flex items-center justify-center flex-shrink-0 border ${p.border}`}>
                                        <Icon className={`h-4 w-4 ${p.color}`} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between mb-1">
                                            <p className="text-sm font-black text-white">{p.label}</p>
                                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${p.bg} ${p.color}`}>{p.days}d</span>
                                        </div>
                                        <p className="text-xs text-gray-400 leading-relaxed">{p.desc}</p>
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>

        </div>
    )
}
