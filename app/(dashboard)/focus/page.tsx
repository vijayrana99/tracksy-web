'use client'

import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import {
    Brain, Plus, Play, Pause, Square, Clock, Calendar,
    Edit2, Trash2, ChevronDown, ChevronRight, Check, X,
    Shield, Zap, Target, Bell, AlertCircle, CheckCircle,
    TrendingUp, Flame, Timer, Save, MoreVertical,
    SkipForward, RotateCcw, Lock, Unlock, GripVertical, Layers
} from 'lucide-react'
import { FocusBlockForm } from '@/components/focus/FocusBlockForm'

// ─── Types ───────────────────────────────────────────────────────────────────

interface FocusBlock {
    id: string;
    label: string | null;
    scheduledStart: string;
    scheduledEnd: string;
    actualStart: string | null;
    actualEnd: string | null;
    recurrence: string;
    recurrenceDayOfWeek: number | null;
    blockedCategories: string[] | null;
    blockedDomains: string[] | null;
    adherenceScore: number | null;
    distractionSeconds: number | null;
    createdAt: string;
    enabled: boolean;
    intentText?: string | null;
}

type CategoryName = 'Entertainment' | 'Social' | 'News' | 'Shopping' | 'Education' | 'Work' | 'Other'

// ─── Constants ────────────────────────────────────────────────────────────────

// ─── Constants ────────────────────────────────────────────────────────────────

const CATEGORIES = ['Entertainment', 'Social', 'News', 'Shopping', 'Education', 'Work', 'Other']

const CAT_META: Record<string, { color: string, bg: string, text: string }> = {
    Entertainment: { color: '#8b5cf6', bg: 'bg-violet-500/15', text: 'text-violet-400' },
    Social: { color: '#a78bfa', bg: 'bg-purple-400/15', text: 'text-purple-400' },
    News: { color: '#f59e0b', bg: 'bg-amber-500/15', text: 'text-amber-400' },
    Shopping: { color: '#ec4899', bg: 'bg-pink-500/15', text: 'text-pink-400' },
    Education: { color: '#34d399', bg: 'bg-emerald-500/15', text: 'text-emerald-400' },
    Work: { color: '#6366f1', bg: 'bg-indigo-500/15', text: 'text-indigo-400' },
    Other: { color: '#6b7280', bg: 'bg-gray-500/15', text: 'text-gray-400' },
}

const COMMON_SITES = ['youtube.com', 'twitter.com', 'reddit.com', 'instagram.com', 'tiktok.com', 'facebook.com']

// ─── Helpers ─────────────────────────────────────────────────────────────────

function fmt(min: number) {
    if (!min || min <= 0) return '0m'
    if (min < 60) return `${Math.round(min)}m`
    const h = Math.floor(min / 60), m = Math.round(min % 60)
    return m ? `${h}h ${m}m` : `${h}h`
}

function fmtDate(d: string | Date) {
    if (!d) return ''
    const date = new Date(d)
    return date.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: 'numeric' })
        + ' @ ' + date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
}

function domainColor(domain: string | null) {
    const p = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#34d399', '#3b82f6', '#ef4444', '#14b8a6', '#f97316', '#a855f7']
    let h = 0; for (const c of (domain || '')) h = c.charCodeAt(0) + ((h << 5) - h)
    return p[Math.abs(h) % p.length]
}

function useCountdown(targetMs: number, paused: boolean = false) {
    const [remaining, setRemaining] = useState(0)

    useEffect(() => {
        setRemaining(Math.max(0, targetMs - Date.now()))
    }, [targetMs])

    useEffect(() => {
        if (paused || remaining <= 0) return
        const t = setInterval(() => {
            setRemaining(prev => Math.max(0, prev - 1000))
        }, 1000)
        return () => clearInterval(t)
    }, [paused, remaining > 0])

    const s = Math.floor(remaining / 1000)
    const pad = (n: number) => String(n).padStart(2, '0')
    const display = `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`
    return { display, totalSec: s }
}

// ─── Small shared bits ────────────────────────────────────────────────────────

function SitePill({ domain, onRemove }: { domain: string, onRemove?: (domain: string) => void }) {
    const bg = domainColor(domain)
    return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold text-white/90"
            style={{ background: `${bg}28`, border: `1px solid ${bg}45` }}>
            <span className="h-1.5 w-1.5 rounded-full flex-shrink-0" style={{ background: bg }} />
            {domain}
            {onRemove && <button onClick={() => onRemove(domain)} className="ml-0.5 hover:opacity-60"><X className="h-2.5 w-2.5" /></button>}
        </span>
    )
}

function CatPill({ name, onRemove }: { name: string, onRemove?: (name: string) => void }) {
    const m = CAT_META[name] || CAT_META.Other
    return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${m.bg} ${m.text}`}
            style={{ border: `1px solid ${m.color}35` }}>
            <Layers className="h-2.5 w-2.5 flex-shrink-0" />
            {name}
            {onRemove && <button onClick={() => onRemove(name)} className="ml-0.5 hover:opacity-60"><X className="h-2.5 w-2.5" /></button>}
        </span>
    )
}

function EditableName({ value, onChange, className = '' }: { value: string, onChange: (val: string) => void, className?: string }) {
    const [editing, setEditing] = useState(false)
    const [draft, setDraft] = useState(value)
    const commit = () => { onChange(draft); setEditing(false) }
    const cancel = () => { setDraft(value); setEditing(false) }
    if (editing) return (
        <div className="flex items-center gap-2">
            <input autoFocus value={draft} onChange={e => setDraft(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') cancel() }}
                className={`bg-gray-800 border border-indigo-500/50 rounded-lg px-3 py-1 text-white focus:outline-none ${className}`} />
            <button onClick={commit} className="size-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center hover:bg-emerald-500/30"><Check className="h-3.5 w-3.5" /></button>
            <button onClick={cancel} className="size-7 rounded-lg bg-gray-800 text-gray-500 flex items-center justify-center hover:bg-gray-700"><X className="h-3.5 w-3.5" /></button>
        </div>
    )
    return (
        <button onClick={() => setEditing(true)} className={`group flex items-center gap-2 text-left hover:text-white transition-colors ${className}`}>
            {value}
            <Edit2 className="h-3 w-3 opacity-0 group-hover:opacity-40 flex-shrink-0" />
        </button>
    )
}

// ─── Active Session Card ──────────────────────────────────────────────────────

// Blocking editor — used in both the active card and the form
function BlockingEditor({
    blockedSites,
    blockedCategories,
    onSitesChange,
    onCatsChange
}: {
    blockedSites: string[],
    blockedCategories: string[],
    onSitesChange: (sites: string[]) => void,
    onCatsChange: (cats: string[]) => void
}) {
    const [input, setInput] = useState('')

    const addSite = (s: string) => { s = s.trim(); if (s && !blockedSites.includes(s)) onSitesChange([...blockedSites, s]); setInput('') }
    const rmSite = (s: string) => onSitesChange(blockedSites.filter(x => x !== s))
    const toggleCat = (c: string) => onCatsChange(
        blockedCategories.includes(c) ? blockedCategories.filter(x => x !== c) : [...blockedCategories, c]
    )

    return (
        <div className="space-y-3">
            {/* Active pills */}
            {(blockedSites.length > 0 || blockedCategories.length > 0) && (
                <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                    {blockedSites.map(s => <SitePill key={s} domain={s} onRemove={rmSite} />)}
                    {blockedCategories.map(c => <CatPill key={c} name={c} onRemove={c => toggleCat(c)} />)}
                </div>
            )}

            {/* Two-column layout for Blocking */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Site-based blocking */}
                <div className="space-y-3">
                    <p className="text-[10px] font-bold text-gray-600 mb-1.5 uppercase tracking-wider">Block by domain</p>

                    {/* Site input */}
                    <div className="flex items-center gap-2">
                        <input value={input} onChange={e => setInput(e.target.value)}
                            onKeyDown={e => { if (e.key === 'Enter') addSite(input) }}
                            placeholder="Block a site (e.g. twitter.com)…"
                            className="flex-1 bg-gray-800/70 border border-gray-700/50 rounded-lg px-3 py-1.5 text-xs text-gray-300 placeholder:text-gray-600 focus:outline-none focus:border-indigo-500/40 transition-all" />
                        <button onClick={() => addSite(input)}
                            className="text-xs font-bold px-3 py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white rounded-lg transition-colors">
                            Add
                        </button>
                    </div>

                    {/* Quick-add common sites */}
                    <div className="flex flex-wrap gap-1">
                        {COMMON_SITES.filter(s => !blockedSites.includes(s)).map(s => (
                            <button key={s} onClick={() => addSite(s)}
                                className="text-[10px] font-semibold text-gray-600 hover:text-gray-400 px-2 py-0.5 rounded hover:bg-gray-800/60 transition-colors">
                                +{s}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Category-based blocking */}
                <div className="space-y-3">
                    <p className="text-[10px] font-bold text-gray-600 mb-1.5 uppercase tracking-wider">Block by category</p>
                    <div className="flex flex-wrap gap-1.5">
                        {CATEGORIES.map(c => {
                            const m = CAT_META[c]
                            const on = blockedCategories.includes(c)
                            return (
                                <button key={c} onClick={() => toggleCat(c)}
                                    className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all border
                      ${on
                                            ? `${m.bg} ${m.text} border-transparent`
                                            : 'bg-transparent text-gray-600 border-gray-800 hover:border-gray-600 hover:text-gray-400'}`}>
                                    {on && <Check className="h-2.5 w-2.5" />}
                                    {c}
                                </button>
                            )
                        })}
                    </div>
                </div>
            </div>
        </div>
    )
}

// ─── Active Session Card ──────────────────────────────────────────────────────

interface ActiveSessionCardProps {
    session: FocusBlock;
    onEnd: () => void;
    onUpdate: (id: string, data: Partial<FocusBlock>) => void;
}

function ActiveSessionCard({ session, onEnd, onUpdate }: ActiveSessionCardProps) {
    const endTime = new Date(new Date(session.scheduledEnd).getTime())
    const [paused, setPaused] = useState(false)
    const [ending, setEnding] = useState(false)
    const { display, totalSec } = useCountdown(endTime.getTime(), paused)

    const handleEnd = async () => {
        if (ending) return
        setEnding(true)
        try {
            await onEnd()
        } finally {
            setEnding(false)
        }
    }

    // Guard: only auto-end after the countdown has actually been running.
    // useCountdown initialises remaining=0, so totalSec starts at 0 on mount
    // before the first effect fires — without this guard it would fire immediately.
    const hasBeenActive = useRef(false)
    useEffect(() => {
        if (totalSec > 0) {
            hasBeenActive.current = true
        } else if (totalSec === 0 && hasBeenActive.current && !ending) {
            handleEnd()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [totalSec])

    const durationMinutes = Math.round((new Date(session.scheduledEnd).getTime() - new Date(session.scheduledStart).getTime()) / 60000)
    const totalSecExpected = durationMinutes * 60
    const elapsed = Math.max(0, totalSecExpected - totalSec)
    const progress = Math.min((elapsed / totalSecExpected) * 100, 100)

    return (
        <div className="relative overflow-hidden bg-gray-900/60 border border-indigo-500/25 rounded-2xl p-6"
            style={{ boxShadow: '0 0 32px rgba(99,102,241,0.07)' }}>
            <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-indigo-500/4 animate-pulse pointer-events-none" />

            {/* Top row */}
            <div className="flex items-start justify-between mb-4">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Active</span>
                    </div>
                    <EditableName value={session.intentText || session.label || 'Unnamed session'} onChange={label => onUpdate(session.id, { label })} className="text-xl font-black text-white" />
                </div>
                <div className="flex items-center gap-2">
                    <button onClick={() => setPaused(p => !p)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black transition-all
              ${paused ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/15 text-amber-400 hover:bg-amber-500/20'}`}>
                        {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                        {paused ? 'Resume' : 'Pause'}
                    </button>
                    <button onClick={handleEnd} disabled={ending}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black bg-red-500/12 text-red-400 hover:bg-red-500/20 disabled:opacity-60 transition-all">
                        {ending ? (
                            <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 100 16v-4l-3 3 3 3v-4a8 8 0 01-8-8z" />
                            </svg>
                        ) : (
                            <Square className="h-3.5 w-3.5 fill-current" />
                        )}
                        {ending ? 'Ending…' : 'End'}
                    </button>
                </div>
            </div>

            {/* Countdown */}
            <div className="mb-4">
                <div className="flex items-baseline gap-3 mb-2">
                    <span className="text-4xl font-black text-white tabular-nums tracking-tight">{display}</span>
                    <span className="text-sm text-gray-500">{paused ? 'paused' : 'remaining'}</span>
                    {/* Extend — inline, unobtrusive */}
                    <div className="flex items-center gap-1 ml-auto">
                        <span className="text-[10px] text-gray-700 mr-0.5">extend</span>
                        {[15, 30, 60].map(m => (
                            <button key={m} onClick={() => {
                                const newEnd = new Date(endTime.getTime() + m * 60 * 1000).toISOString();
                                onUpdate(session.id, { scheduledEnd: newEnd });
                            }}
                                className="px-2 py-0.5 rounded text-[11px] font-bold text-gray-600 hover:text-indigo-400 hover:bg-indigo-500/10 transition-all">
                                +{m}m
                            </button>
                        ))}
                    </div>
                </div>
                <div className="w-full bg-gray-800 h-1.5 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-1000"
                        style={{ width: `${progress}%`, background: 'linear-gradient(90deg, #6366f1, #34d399)' }} />
                </div>
                <div className="flex justify-between mt-1">
                    <span className="text-[10px] text-gray-600">Started {new Date(session.scheduledStart).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</span>
                    <span className="text-[10px] text-gray-600">Ends {endTime.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</span>
                </div>
            </div>

            {/* Blocking */}
            <div className="border-t border-gray-800/50 pt-4">
                <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                    <Lock className="h-3 w-3" /> Blocking
                </p>
                <BlockingEditor
                    blockedSites={session.blockedDomains || []}
                    blockedCategories={session.blockedCategories || []}
                    onSitesChange={s => onUpdate(session.id, { blockedDomains: s })}
                    onCatsChange={c => onUpdate(session.id, { blockedCategories: c })}
                />
            </div>
        </div>
    )
}

// ─── Upcoming Block Row ───────────────────────────────────────────────────────

// ─── Upcoming Block Row ───────────────────────────────────────────────────────

interface BlockRowProps {
    block: FocusBlock;
    onEdit: (block: FocusBlock) => void;
    onDelete: (id: string) => void;
    onToggle: (id: string, enabled: boolean) => void;
}

function BlockRow({ block, onEdit, onDelete, onToggle }: BlockRowProps) {
    const color = domainColor(block.label || null)
    const allBlocked = [...(block.blockedDomains || []), ...(block.blockedCategories || [])]

    return (
        <div className={`flex items-center gap-4 px-5 py-4 border-b border-gray-800/40 last:border-0 hover:bg-gray-800/20 transition-colors group ${!block.enabled ? 'opacity-40' : ''}`}>
            <div className="w-1 h-10 rounded-full flex-shrink-0" style={{ background: block.enabled ? color : '#374151' }} />
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                    <p className="text-sm font-black text-white">{block.label || 'Untitled Block'}</p>
                    {!block.enabled && <span className="text-[9px] font-black text-gray-600 bg-gray-800 px-2 py-0.5 rounded-full">PAUSED</span>}
                </div>
                <p className="text-[11px] text-gray-500 mb-1.5">
                    {fmtDate(block.scheduledStart)} · {fmt(Math.round((new Date(block.scheduledEnd).getTime() - new Date(block.scheduledStart).getTime()) / 60000))}
                </p>
                {allBlocked.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                        {(block.blockedDomains || []).slice(0, 3).map(s => <SitePill key={s} domain={s} />)}
                        {(block.blockedCategories || []).map(c => <CatPill key={c} name={c} />)}
                        {(block.blockedDomains || []).length > 3 && (
                            <span className="text-[10px] text-gray-600 self-center">+{(block.blockedDomains || []).length - 3} more</span>
                        )}
                    </div>
                )}
            </div>
            {/* Row actions — appear on hover */}
            <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => onToggle(block.id, !block.enabled)}
                    className={`size-8 rounded-lg flex items-center justify-center transition-colors
            ${block.enabled ? 'bg-amber-500/10 text-amber-500 hover:bg-amber-500/20' : 'bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20'}`}>
                    {block.enabled ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
                <button onClick={() => onEdit(block)} className="size-8 rounded-lg bg-gray-800 hover:bg-gray-700 flex items-center justify-center text-gray-400 transition-colors">
                    <Edit2 className="h-3.5 w-3.5" />
                </button>
                <button onClick={() => onDelete(block.id)} className="size-8 rounded-lg bg-gray-800 hover:bg-red-500/15 flex items-center justify-center text-gray-500 hover:text-red-400 transition-colors">
                    <Trash2 className="h-3.5 w-3.5" />
                </button>
            </div>
        </div>
    )
}

// ─── Adherence ────────────────────────────────────────────────────────────────

function AdherenceSection({ blocks }: { blocks: FocusBlock[] }) {
    const valid = blocks.filter(b => b.adherenceScore !== null).slice(0, 7).reverse();
    const rate = valid.length ? Math.round(valid.reduce((acc, b) => acc + (b.adherenceScore || 0), 0) / valid.length) : null

    let streak = 0
    for (let i = valid.length - 1; i >= 0; i--) {
        if ((valid[i].adherenceScore || 0) >= 90) streak++;
        else break
    }

    return (
        <div className="bg-gray-900/50 border border-gray-800/60 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-indigo-400" />
                    <p className="text-sm font-black text-white">Recent Adherence</p>
                    {/* Info tooltip */}
                    <div className="relative group">
                        <AlertCircle className="h-3.5 w-3.5 text-gray-600 hover:text-gray-400 cursor-pointer transition-colors" />
                        <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-64 z-50
                            invisible group-hover:visible opacity-0 group-hover:opacity-100
                            transition-all duration-150 pointer-events-none">
                            <div className="bg-gray-800 border border-gray-700/60 rounded-xl p-3 shadow-xl text-left">
                                <p className="text-xs font-black text-white mb-1">What is Adherence?</p>
                                <p className="text-[11px] text-gray-400 leading-relaxed mb-2">
                                    How well you stayed distraction-free during each focus session.
                                    100% = no blocked sites visited. Lower = more distractions.
                                </p>
                                <div className="space-y-0.5 mb-2">
                                    {[
                                        { color: 'bg-emerald-500', label: 'Excellent', range: '≥ 90%' },
                                        { color: 'bg-amber-500', label: 'Good', range: '50–89%' },
                                        { color: 'bg-indigo-500', label: 'Improving', range: '< 50%' },
                                    ].map(({ color, label, range }) => (
                                        <div key={label} className="flex items-center gap-2">
                                            <span className={`h-2 w-2 rounded-sm ${color} opacity-80 shrink-0`} />
                                            <span className="text-[11px] text-gray-300 font-semibold">{label}</span>
                                            <span className="text-[11px] text-gray-600">{range}</span>
                                        </div>
                                    ))}
                                </div>
                                <p className="text-[11px] text-gray-500">
                                    🔥 Streak = consecutive sessions at 90%+
                                </p>
                                {/* Arrow */}
                                <div className="absolute left-1/2 -translate-x-1/2 top-full w-2 h-2 bg-gray-800 border-r border-b border-gray-700/60 rotate-45 -mt-1" />
                            </div>
                        </div>
                    </div>
                </div>
                {rate !== null && (
                    <div className="flex items-center gap-3">
                        <span className={`text-lg font-black ${rate >= 75 ? 'text-emerald-400' : rate >= 50 ? 'text-amber-400' : 'text-red-400'}`}>{rate}%</span>
                        {streak > 0 && <span className="text-sm font-black text-amber-400">{streak}d 🔥</span>}
                    </div>
                )}
            </div>

            {rate === null ? (
                <div className="flex flex-col items-center py-6 gap-2 text-center">
                    <CheckCircle className="h-7 w-7 text-gray-700" />
                    <p className="text-gray-500 text-sm font-bold">Complete sessions to see stats.</p>
                </div>
            ) : (
                <>
                    <div className="flex items-end gap-1.5 h-14 mb-2">
                        {valid.map((b, i) => {
                            const pct = b.adherenceScore || 0
                            const col = pct >= 90 ? '#34d399' : pct >= 50 ? '#f59e0b' : '#6366f1'
                            return (
                                <div key={b.id} className="flex-1 flex flex-col items-center gap-1 justify-end">
                                    <div className="w-full bg-gray-800 rounded-t-sm relative" style={{ height: 48 }}>
                                        <div className="absolute bottom-0 w-full rounded-t-sm" style={{ height: `${pct}%`, background: col, opacity: 0.85 }} />
                                    </div>
                                    <span className="text-[9px] text-gray-600">{new Date(b.scheduledStart).getDate()}</span>
                                </div>
                            )
                        })}
                    </div>
                    <div className="flex items-center gap-4 text-[10px] text-gray-600 font-semibold">
                        {[
                            { color: 'bg-emerald-500', label: 'Excellent' },
                            { color: 'bg-amber-500', label: 'Good' },
                            { color: 'bg-indigo-500', label: 'Improving' }
                        ].map(({ color, label }) => (
                            <span key={label} className="flex items-center gap-1">
                                <span className={`h-1.5 w-1.5 rounded-sm ${color} opacity-80`} />
                                {label}
                            </span>
                        ))}
                    </div>
                </>
            )}
        </div>
    )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function FocusPage() {
    const [active, setActive] = useState<FocusBlock | null>(null)
    const [blocks, setBlocks] = useState<FocusBlock[]>([])
    const [intentText, setIntentText] = useState('')
    const [loading, setLoading] = useState(true)
    const [starting, setStarting] = useState(false)
    const [editingBlock, setEditingBlock] = useState<FocusBlock | 'new' | null>(null)

    const fetchData = useCallback(async () => {
        try {
            const [blocksRes, settingsRes] = await Promise.all([
                fetch('/api/focus/blocks'),
                fetch('/api/settings')
            ])
            if (blocksRes.ok && settingsRes.ok) {
                const blocksData = await blocksRes.json()
                const settingsData = await settingsRes.json()
                setBlocks(blocksData.blocks || [])
                setActive(settingsData.activeFocusBlock)
            }
        } catch (err) {
            console.error('Failed to fetch focus data:', err)
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => { fetchData() }, [fetchData])

    const upcoming = useMemo(() => {
        return (blocks || []).filter(b => new Date(b.scheduledStart) > new Date()).sort((a, b) => new Date(a.scheduledStart).getTime() - new Date(b.scheduledStart).getTime())
    }, [blocks]);

    const handleStartQuickSession = async () => {
        if (!intentText.trim() || starting) return
        setStarting(true)
        try {
            const now = new Date()
            const end = new Date(now.getTime() + 30 * 60 * 1000)

            const blockRes = await fetch('/api/focus/blocks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    label: 'Quick Focus',
                    scheduledStart: now.toISOString(),
                    scheduledEnd: end.toISOString()
                })
            })

            if (blockRes.ok) {
                const { block } = await blockRes.json()
                await fetch('/api/ai/intents', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        intentText,
                        focusBlockId: block.id
                    })
                })
                setIntentText('')
                fetchData()
            }
        } catch (err) {
            console.error('Failed to start quick session:', err)
        } finally {
            setStarting(false)
        }
    }

    const handleEndSession = async () => {
        if (!active) return
        try {
            await fetch(`/api/focus/blocks/${active.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ actualEnd: new Date().toISOString() })
            })
            fetchData()
        } catch (err) {
            console.error('Failed to end session:', err)
        }
    }

    const handleUpdateBlock = async (id: string, data: Partial<FocusBlock>) => {
        try {
            const res = await fetch(`/api/focus/blocks/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            })
            if (res.ok) fetchData()
        } catch (err) {
            console.error('Failed to update block:', err)
        }
    }

    const handleSaveBlock = async (block: Partial<FocusBlock> & { id?: string }) => {
        try {
            const isNew = !block.id;
            const res = await fetch(isNew ? '/api/focus/blocks' : `/api/focus/blocks/${block.id}`, {
                method: isNew ? 'POST' : 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(block)
            })
            if (res.ok) {
                fetchData()
                setEditingBlock(null)
            }
        } catch (err) {
            console.error('Failed to save block:', err)
        }
    }

    const handleDeleteBlock = async (id: string) => {
        try {
            const res = await fetch(`/api/focus/blocks/${id}`, { method: 'DELETE' })
            if (res.ok) fetchData()
        } catch (err) {
            console.error('Failed to delete block:', err)
        }
    }

    if (loading) {
        return <div className="text-gray-400">Loading focus blocks...</div>
    }

    return (
        <div className="space-y-6">
            {/* Top Row — Consistent Action Row */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-2xl font-black text-white">Focus Mode</h2>
                    <p className="text-sm text-gray-500">Schedule deep work sessions and block distractions.</p>
                </div>
                <button onClick={() => setEditingBlock('new')}
                    className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-black px-4 py-2.5 rounded-xl transition-all shadow-lg shadow-indigo-500/20 whitespace-nowrap">
                    <Plus className="h-4 w-4" /> Schedule Block
                </button>
            </div>

            {/* Active session */}
            {active ? (
                <ActiveSessionCard
                    session={active}
                    onEnd={handleEndSession}
                    onUpdate={handleUpdateBlock}
                />
            ) : (
                <div className="bg-gray-900/40 border border-dashed border-gray-700/60 rounded-2xl px-6 py-10 flex flex-col items-center gap-4 text-center">
                    <div className="size-12 rounded-2xl bg-gray-800/60 flex items-center justify-center">
                        <Play className="h-6 w-6 text-gray-600" />
                    </div>
                    <div className="space-y-1">
                        <p className="text-gray-500 font-bold">No active session</p>
                        <p className="text-gray-600 text-xs max-w-sm">Setting a clear intent increases your focus. What are you working on?</p>
                    </div>

                    <div className="w-full max-w-md space-y-3">
                        <input
                            value={intentText}
                            onChange={e => setIntentText(e.target.value)}
                            onKeyDown={e => { if (e.key === 'Enter') handleStartQuickSession() }}
                            placeholder="e.g. Finish the design report…"
                            className="w-full bg-gray-800 border border-gray-700/60 rounded-xl px-4 py-3 text-sm text-gray-200 placeholder:text-gray-600 focus:outline-none focus:border-indigo-500/50 transition-all font-medium"
                        />
                        <button
                            onClick={handleStartQuickSession}
                            disabled={!intentText.trim() || starting}
                            className="w-full flex items-center justify-center gap-2 bg-indigo-600/80 hover:bg-indigo-600 disabled:opacity-50 text-white text-sm font-black px-4 py-3 rounded-xl transition-all shadow-lg shadow-indigo-500/15"
                        >
                            {starting ? (
                                <>
                                    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 100 16v-4l-3 3 3 3v-4a8 8 0 01-8-8z" />
                                    </svg>
                                    Starting…
                                </>
                            ) : (
                                <><Plus className="h-4 w-4" /> Start 30m Focus Session</>
                            )}
                        </button>
                    </div>
                </div>
            )}

            {/* Upcoming blocks */}
            <div className="bg-gray-900/50 border border-gray-800/60 rounded-2xl overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-800/50 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-indigo-400" />
                        <p className="text-sm font-black text-white">Upcoming Blocks</p>
                        {upcoming.length > 0 && <span className="text-[10px] text-gray-600 bg-gray-800 px-2 py-0.5 rounded-full">{upcoming.length}</span>}
                    </div>
                    <button onClick={() => setEditingBlock('new')}
                        className="flex items-center gap-1 text-[11px] font-black text-indigo-400 hover:text-indigo-300 transition-colors">
                        <Plus className="h-3 w-3" /> Add
                    </button>
                </div>

                {upcoming.length === 0 ? (
                    <div className="py-10 flex flex-col items-center gap-2 text-center">
                        <Calendar className="h-7 w-7 text-gray-700" />
                        <p className="text-gray-500 text-sm font-bold">No upcoming blocks</p>
                        <button onClick={() => setEditingBlock('new')} className="text-indigo-400 text-xs hover:underline">Schedule one</button>
                    </div>
                ) : upcoming.map(block => (
                    <BlockRow
                        key={block.id}
                        block={block}
                        onEdit={b => setEditingBlock(b)}
                        onDelete={handleDeleteBlock}
                        onToggle={(id, enabled) => handleUpdateBlock(id, { enabled })}
                    />
                ))}
            </div>

            {/* Adherence */}
            <AdherenceSection blocks={blocks} />

            {/* Modal Form */}
            <FocusBlockForm
                isOpen={!!editingBlock}
                onClose={() => setEditingBlock(null)}
                onSave={handleSaveBlock}
                initialData={editingBlock === 'new' ? null : editingBlock}
            />
        </div>
    )
}
