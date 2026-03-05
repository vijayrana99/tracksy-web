'use client'

import { useState, useEffect } from 'react'
import { X, Calendar, Clock, Shield, Layers, Plus, Save, Check } from 'lucide-react'
import { DateTimePickerInput } from '@/components/ui/DatePicker'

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
    enabled: boolean;
}

interface FocusBlockFormProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (block: Partial<FocusBlock> & { id?: string }) => void;
    initialData?: FocusBlock | null;
}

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

// ─── Sub-components ───────────────────────────────────────────────────────────

function SitePill({ domain, onRemove }: { domain: string, onRemove?: (domain: string) => void }) {
    const p = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#34d399', '#3b82f6', '#ef4444', '#14b8a6', '#f97316', '#a855f7']
    let h = 0; for (const c of (domain || '')) h = c.charCodeAt(0) + ((h << 5) - h)
    const bg = p[Math.abs(h) % p.length]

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

export function FocusBlockForm({ isOpen, onClose, onSave, initialData }: FocusBlockFormProps) {
    const [name, setName] = useState('')
    const [date, setDate] = useState('')
    const [duration, setDuration] = useState(60)
    const [blocked, setBlocked] = useState<string[]>([])
    const [blockedCats, setBlockedCats] = useState<string[]>([])
    const [siteInput, setSiteInput] = useState('')
    const [blockTab, setBlockTab] = useState<'site' | 'category'>('site')
    const [errors, setErrors] = useState<Record<string, string>>({})

    useEffect(() => {
        if (isOpen) {
            setName(initialData?.label || '')
            setDate(initialData?.scheduledStart || new Date().toISOString())
            if (initialData) {
                const start = new Date(initialData.scheduledStart)
                const end = new Date(initialData.scheduledEnd)
                setDuration(Math.round((end.getTime() - start.getTime()) / 60000))
            } else {
                setDuration(60)
            }
            setBlocked(initialData?.blockedDomains || [])
            setBlockedCats(initialData?.blockedCategories || [])
            setErrors({})
        }
    }, [isOpen, initialData])

    if (!isOpen) return null

    const validate = () => {
        const e: Record<string, string> = {}
        if (!name.trim()) e.name = 'Name is required'
        if (!date) e.date = 'Pick a date & time'
        if (duration <= 0) e.duration = 'Must be > 0'
        setErrors(e)
        return Object.keys(e).length === 0
    }

    const handleSave = () => {
        if (!validate()) return
        const start = new Date(date)
        const end = new Date(start.getTime() + duration * 60 * 1000)
        onSave({
            id: initialData?.id,
            label: name.trim(),
            scheduledStart: start.toISOString(),
            scheduledEnd: end.toISOString(),
            blockedDomains: blocked,
            blockedCategories: blockedCats,
            enabled: initialData?.enabled ?? true,
        })
        onClose()
    }

    const field = 'w-full bg-gray-900 border rounded-xl px-4 py-2.5 text-sm text-gray-200 placeholder:text-gray-600 focus:outline-none transition-all'

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4" onClick={onClose}>
            <div className="w-full max-w-lg bg-gray-950 border border-gray-800/80 rounded-2xl shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className="flex items-center justify-between border-b border-gray-800/60 px-6 py-4">
                    <h2 className="text-lg font-black text-white">{initialData ? 'Edit Focus Block' : 'Schedule Focus Block'}</h2>
                    <button onClick={onClose} className="p-2 text-gray-500 hover:text-white transition-colors">
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Form Body */}
                <div className="p-6 space-y-5">
                    {/* Name */}
                    <div>
                        <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest block mb-1.5">Name</label>
                        <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Deep Work Morning"
                            className={`${field} ${errors.name ? 'border-red-500/50' : 'border-gray-800 hover:border-gray-700/60 focus:border-indigo-500/50'}`} />
                        {errors.name && <p className="text-red-400 text-[10px] mt-1">{errors.name}</p>}
                    </div>

                    {/* Date + Duration */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest block mb-1.5 flex items-center gap-1">
                                <Calendar className="h-3 w-3" /> Date & Time
                            </label>
                            <DateTimePickerInput
                                value={date}
                                onChange={setDate}
                                placeholder="Select start time"
                            />
                            {errors.date && <p className="text-red-400 text-[10px] mt-1">{errors.date}</p>}
                        </div>
                        <div>
                            <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest block mb-1.5 flex items-center gap-1">
                                <Clock className="h-3 w-3" /> Duration (min)
                            </label>
                            <input type="number" min={1} value={duration} onChange={e => setDuration(Number(e.target.value))}
                                className={`${field} ${errors.duration ? 'border-red-500/50' : 'border-gray-800 hover:border-gray-700/60 focus:border-indigo-500/50'}`} />
                            {errors.duration && <p className="text-red-400 text-[10px] mt-1">{errors.duration}</p>}
                        </div>
                    </div>

                    {/* Blocking */}
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest flex items-center gap-1.5">
                                <Shield className="h-3 w-3" /> What to Block
                            </label>
                            <div className="flex items-center gap-1 bg-gray-900 border border-gray-800 p-0.5 rounded-lg">
                                <button onClick={() => setBlockTab('site')} className={`px-2.5 py-1 rounded text-[10px] font-black transition-all ${blockTab === 'site' ? 'bg-gray-800 text-white shadow-sm' : 'text-gray-500 hover:text-gray-300'}`}>Sites</button>
                                <button onClick={() => setBlockTab('category')} className={`px-2.5 py-1 rounded text-[10px] font-black transition-all ${blockTab === 'category' ? 'bg-gray-800 text-white shadow-sm' : 'text-gray-500 hover:text-gray-300'}`}>Categories</button>
                            </div>
                        </div>

                        <div className="bg-gray-900/40 border border-gray-800/80 rounded-xl p-4 space-y-4">
                            {blockTab === 'site' ? (
                                <div className="space-y-4">
                                    <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                                        {blocked.map(s => <SitePill key={s} domain={s} onRemove={domain => setBlocked(b => b.filter(x => x !== domain))} />)}
                                        {blocked.length === 0 && <p className="text-xs text-gray-600">No sites blocked.</p>}
                                    </div>
                                    <div className="flex gap-2">
                                        <input value={siteInput} onChange={e => setSiteInput(e.target.value)}
                                            onKeyDown={e => { if (e.key === 'Enter') { if (siteInput && !blocked.includes(siteInput)) setBlocked([...blocked, siteInput]); setSiteInput('') } }}
                                            placeholder="e.g. twitter.com"
                                            className="flex-1 bg-gray-800 border border-gray-700/50 rounded-lg px-3 py-1.5 text-xs text-gray-300 placeholder:text-gray-600 focus:outline-none focus:border-indigo-500/50 transition-all" />
                                        <button onClick={() => { if (siteInput && !blocked.includes(siteInput)) setBlocked([...blocked, siteInput]); setSiteInput('') }}
                                            className="px-4 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-500 transition-colors">Add</button>
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {COMMON_SITES.filter(s => !blocked.includes(s)).map(s => (
                                            <button key={s} onClick={() => setBlocked([...blocked, s])}
                                                className="text-[10px] font-bold text-gray-600 hover:text-gray-400 transition-colors">+{s}</button>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                                        {blockedCats.map(c => <CatPill key={c} name={c} onRemove={cat => setBlockedCats(b => b.filter(x => x !== cat))} />)}
                                        {blockedCats.length === 0 && <p className="text-xs text-gray-600">No categories blocked.</p>}
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {CATEGORIES.map(c => {
                                            const m = CAT_META[c]
                                            const on = blockedCats.includes(c)
                                            return (
                                                <button key={c} onClick={() => setBlockedCats(on ? blockedCats.filter(x => x !== c) : [...blockedCats, c])}
                                                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all
                            ${on ? `${m.bg} ${m.text} border-transparent` : 'bg-transparent text-gray-600 border-gray-800 hover:border-gray-600 hover:text-gray-400'}`}>
                                                    {on && <Check className="h-3 w-3" />}
                                                    {c}
                                                </button>
                                            )
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex items-center gap-3 px-6 py-4 bg-gray-900/50 border-t border-gray-800/60">
                    <button onClick={onClose} className="flex-1 py-2.5 text-sm font-bold text-gray-400 hover:text-white hover:bg-gray-800 rounded-xl transition-all">Cancel</button>
                    <button onClick={handleSave} className="flex-[1.5] flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-black py-2.5 rounded-xl transition-all shadow-lg shadow-indigo-500/20">
                        <Save className="h-4 w-4" /> {initialData ? 'Save Changes' : 'Create Focus Block'}
                    </button>
                </div>
            </div>
        </div>
    )
}
