'use client'

import { useState, useEffect } from 'react'
import { X, Target, Save } from 'lucide-react'
import { DatePickerInput } from '@/components/ui/DatePicker'

interface GoalFormProps {
    isOpen: boolean
    onClose: () => void
    onSuccess: () => void
    editGoal?: {
        id: string
        goalType: string
        scope: string
        domain?: string | null
        category?: string | null
        targetSeconds?: number | null
        targetDays?: number | null
        label?: string | null
        startsOn?: string | null
        endsOn?: string | null
    } | null
}

const GOAL_TYPES = [
    { value: 'daily_limit', label: 'Daily Limit' },
    { value: 'weekly_limit', label: 'Weekly Limit' },
    { value: 'daily_minimum', label: 'Daily Minimum' },
    { value: 'weekly_minimum', label: 'Weekly Minimum' },
    { value: 'streak', label: 'Streak' },
]

const SCOPES = [
    { value: 'domain', label: 'Specific Domain' },
    { value: 'category', label: 'Category' },
    { value: 'total', label: 'Total Time' },
]

const CATEGORIES = ['work', 'social', 'entertainment', 'news', 'shopping', 'education', 'other']

// Helper to format date to YYYY-MM-DD
function formatDateToYYYYMMDD(dateStr: string | null | undefined): string {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    if (isNaN(date.getTime())) return ''
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
}

export function GoalForm({ isOpen, onClose, onSuccess, editGoal }: GoalFormProps) {
    const isEdit = !!editGoal
    const [goalType, setGoalType] = useState(editGoal?.goalType ?? 'daily_limit')
    const [scope, setScope] = useState(editGoal?.scope ?? 'domain')
    const [domain, setDomain] = useState(editGoal?.domain ?? '')
    const [category, setCategory] = useState(editGoal?.category ?? '')
    const [label, setLabel] = useState(editGoal?.label ?? '')
    const [targetHours, setTargetHours] = useState(editGoal?.targetSeconds ? String(Math.floor(editGoal.targetSeconds / 3600)) : '')
    const [targetMinutes, setTargetMinutes] = useState(editGoal?.targetSeconds ? String(Math.floor((editGoal.targetSeconds % 3600) / 60)) : '')
    const [targetDays, setTargetDays] = useState(editGoal?.targetDays ? String(editGoal.targetDays) : '')
    const [startsOn, setStartsOn] = useState(editGoal?.startsOn ?? '')
    const [endsOn, setEndsOn] = useState(editGoal?.endsOn ?? '')
    const [error, setError] = useState('')
    const [submitting, setSubmitting] = useState(false)

    // Update form state when editGoal changes
    useEffect(() => {
        if (isOpen) {
            setGoalType(editGoal?.goalType ?? 'daily_limit')
            setScope(editGoal?.scope ?? 'domain')
            setDomain(editGoal?.domain ?? '')
            setCategory(editGoal?.category ?? '')
            setLabel(editGoal?.label ?? '')
            setTargetHours(editGoal?.targetSeconds ? String(Math.floor(editGoal.targetSeconds / 3600)) : '')
            setTargetMinutes(editGoal?.targetSeconds ? String(Math.floor((editGoal.targetSeconds % 3600) / 60)) : '')
            setTargetDays(editGoal?.targetDays ? String(editGoal.targetDays) : '')
            setStartsOn(formatDateToYYYYMMDD(editGoal?.startsOn))
            setEndsOn(formatDateToYYYYMMDD(editGoal?.endsOn))
            setError('')
        }
    }, [editGoal, isOpen])

    if (!isOpen) return null

    const isStreak = goalType === 'streak'
    const targetSeconds = isStreak
        ? null
        : (parseInt(targetHours || '0') * 3600) + (parseInt(targetMinutes || '0') * 60)

    const handleSubmit = async (e?: React.FormEvent) => {
        if (e) e.preventDefault()
        setError('')

        if (!isStreak && (!targetHours && !targetMinutes)) {
            setError('Please enter a target duration.')
            return
        }
        if (isStreak && !targetDays) {
            setError('Please enter the number of streak days.')
            return
        }
        if (scope === 'domain' && !domain.trim()) {
            setError('Please enter a domain (e.g. youtube.com).')
            return
        }
        if (scope === 'category' && !category.trim()) {
            setError('Please select a category.')
            return
        }

        setSubmitting(true)
        try {
            const body: Record<string, unknown> = {
                goalType,
                scope,
                label: label.trim() || undefined,
                domain: scope === 'domain' ? domain.trim() : undefined,
                category: scope === 'category' ? category : undefined,
                targetSeconds: isStreak ? undefined : targetSeconds,
                targetDays: isStreak ? parseInt(targetDays) : undefined,
                startsOn: startsOn || undefined,
                endsOn: endsOn || undefined,
            }

            const url = isEdit ? `/api/goals/${editGoal!.id}` : '/api/goals'
            const method = isEdit ? 'PATCH' : 'POST'

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            })

            if (!res.ok) {
                const data = await res.json().catch(() => ({}))
                setError(data.error || 'Failed to save goal. Please try again.')
                return
            }

            onSuccess()
            onClose()
        } catch {
            setError('Network error. Please try again.')
        } finally {
            setSubmitting(false)
        }
    }

    const field = 'w-full bg-gray-800 border rounded-xl px-4 py-2.5 text-sm text-gray-200 placeholder:text-gray-600 focus:outline-none transition-all'
    const lbl = 'text-[10px] font-black text-gray-500 uppercase tracking-widest block mb-1.5'

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4" onClick={onClose}>
            <div className="w-full max-w-md bg-gray-900 border border-gray-700/60 rounded-2xl shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-5 border-b border-gray-800/60">
                    <div className="flex items-center gap-3">
                        <div className="size-8 rounded-xl bg-indigo-500/15 flex items-center justify-center">
                            <Target className="h-4 w-4 text-indigo-400" />
                        </div>
                        <h2 className="text-base font-black text-white">{isEdit ? 'Edit Goal' : 'Create Goal'}</h2>
                    </div>
                    <button onClick={onClose} className="size-8 rounded-lg bg-gray-800 hover:bg-gray-700 flex items-center justify-center text-gray-400 transition-colors">
                        <X className="h-4 w-4" />
                    </button>
                </div>

                {/* Form Body */}
                <div className="px-6 py-5 space-y-4">
                    {/* Goal Name */}
                    <div>
                        <label className={lbl}>Goal Name <span className="text-gray-700 font-normal normal-case">(optional)</span></label>
                        <input value={label} onChange={e => setLabel(e.target.value)} placeholder="e.g. No more than 1h social media"
                            className={field + " border-gray-700/50 focus:border-indigo-500/50"} />
                    </div>

                    {/* Type + Scope Side-by-Side */}
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className={lbl}>Goal Type</label>
                            <select value={goalType} onChange={e => setGoalType(e.target.value)}
                                className={field + " border-gray-700/50 focus:border-indigo-500/50"}>
                                {GOAL_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className={lbl}>Scope</label>
                            <select value={scope} onChange={e => { setScope(e.target.value); setDomain(''); setCategory('') }}
                                className={field + " border-gray-700/50 focus:border-indigo-500/50"}>
                                {SCOPES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                            </select>
                        </div>
                    </div>

                    {/* Domain / Category Target */}
                    {scope !== 'total' && (
                        <div>
                            <label className={lbl}>{scope === 'category' ? 'Category' : 'Domain'}</label>
                            {scope === 'domain' ? (
                                <input value={domain} onChange={e => setDomain(e.target.value)} placeholder="e.g. youtube.com"
                                    className={`${field} ${error && !domain ? 'border-red-500/50' : 'border-gray-700/50 focus:border-indigo-500/50'}`} />
                            ) : (
                                <select value={category} onChange={e => setCategory(e.target.value)}
                                    className={`${field} ${error && !category ? 'border-red-500/50' : 'border-gray-700/50 focus:border-indigo-500/50'}`}>
                                    <option value="">Select a category</option>
                                    {CATEGORIES.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
                                </select>
                            )}
                        </div>
                    )}

                    {/* Duration or Streak */}
                    <div>
                        <label className={lbl}>
                            {isStreak ? 'Streak Length' : 'Target Duration'}
                            {!isStreak && (Number(targetHours) > 0 || Number(targetMinutes) > 0) &&
                                <span className="text-gray-600 font-normal normal-case ml-2">= {Number(targetHours) > 0 ? `${targetHours}h ` : ''}{Number(targetMinutes) > 0 ? `${targetMinutes}m` : ''}</span>}
                        </label>
                        {isStreak ? (
                            <div className="relative">
                                <input type="number" min={1} value={targetDays} onChange={e => setTargetDays(e.target.value)}
                                    className={`${field} ${error && !targetDays ? 'border-red-500/50' : 'border-gray-700/50 focus:border-indigo-500/50'}`} placeholder="e.g. 7" />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-600 font-bold pointer-events-none">days</span>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 gap-3">
                                <div className="relative">
                                    <input type="number" min={0} value={targetHours} onChange={e => setTargetHours(e.target.value)}
                                        className={`${field} ${error && !targetHours && !targetMinutes ? 'border-red-500/50' : 'border-gray-700/50 focus:border-indigo-500/50'} pr-8`} placeholder="0" />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-600 font-bold pointer-events-none">h</span>
                                </div>
                                <div className="relative">
                                    <input type="number" min={0} value={targetMinutes} onChange={e => setTargetMinutes(e.target.value)}
                                        className={`${field} ${error && !targetHours && !targetMinutes ? 'border-red-500/50' : 'border-gray-700/50 focus:border-indigo-500/50'} pr-8`} placeholder="0" />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-600 font-bold pointer-events-none">m</span>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Dates Side-by-Side */}
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className={lbl}>Starts On <span className="text-gray-700 font-normal normal-case">(optional)</span></label>
                            <DatePickerInput value={startsOn} onChange={setStartsOn} placeholder="Select date" />
                        </div>
                        <div>
                            <label className={lbl}>Ends On <span className="text-gray-700 font-normal normal-case">(optional)</span></label>
                            <DatePickerInput value={endsOn} onChange={setEndsOn} placeholder="Select date" minDate={startsOn ? new Date(startsOn) : undefined} />
                        </div>
                    </div>

                    {error && (
                        <p className="rounded-lg bg-red-500/10 px-3 py-2 text-[11px] font-bold text-red-400 border border-red-500/20">{error}</p>
                    )}
                </div>

                {/* Footer Buttons */}
                <div className="px-6 py-4 border-t border-gray-800/60 flex items-center gap-3">
                    <button onClick={() => handleSubmit()} disabled={submitting}
                        className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-black py-2.5 rounded-xl transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-50">
                        {submitting ? 'Saving...' : (isEdit ? 'Save Changes' : 'Create Goal')}
                    </button>
                    <button onClick={onClose}
                        className="px-5 py-2.5 text-sm font-bold text-gray-500 hover:text-gray-300 hover:bg-gray-800 rounded-xl transition-all">
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    )
}
