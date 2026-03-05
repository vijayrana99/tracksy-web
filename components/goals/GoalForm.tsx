'use client'

import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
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

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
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
            setError('Please enter a category.')
            return
        }

        setSubmitting(true)
        try {
            const body: Record<string, unknown> = {
                goalType,
                scope,
                label: label.trim() || undefined,
                domain: scope === 'domain' ? domain.trim() : undefined,
                category: scope === 'category' ? category.trim() : undefined,
                targetSeconds: isStreak ? undefined : targetSeconds,
                targetDays: isStreak ? parseInt(targetDays) : undefined,
                startsOn: startsOn || undefined,
                endsOn: endsOn || undefined,
            }

            console.log('[GoalForm] Sending payload:', JSON.stringify(body, null, 2))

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

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
            <div
                className="w-full max-w-md rounded-xl border border-gray-700 bg-gray-900 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-gray-800 px-6 py-4">
                    <h2 className="text-lg font-semibold text-gray-100">{isEdit ? 'Edit Goal' : 'Create Goal'}</h2>
                    <button onClick={onClose} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-800 hover:text-gray-100 transition-colors">
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-4 p-6">
                    {/* Label */}
                    <div>
                        <label className="mb-1 block text-sm font-medium text-gray-300">Goal Name <span className="text-gray-500">(optional)</span></label>
                        <input
                            type="text"
                            placeholder="e.g. No more than 1h social media"
                            className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 placeholder-gray-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                            value={label}
                            onChange={(e) => setLabel(e.target.value)}
                            maxLength={100}
                        />
                    </div>

                    {/* Goal Type */}
                    {!isEdit && (
                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-300">Goal Type</label>
                            <select
                                className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                value={goalType}
                                onChange={(e) => setGoalType(e.target.value)}
                            >
                                {GOAL_TYPES.map((t) => (
                                    <option key={t.value} value={t.value}>{t.label}</option>
                                ))}
                            </select>
                        </div>
                    )}

                    {/* Scope */}
                    {!isEdit && (
                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-300">Scope</label>
                            <select
                                className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                value={scope}
                                onChange={(e) => setScope(e.target.value)}
                            >
                                {SCOPES.map((s) => (
                                    <option key={s.value} value={s.value}>{s.label}</option>
                                ))}
                            </select>
                        </div>
                    )}

                    {/* Domain / Category inputs */}
                    {scope === 'domain' && (
                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-300">Domain</label>
                            <input
                                type="text"
                                placeholder="e.g. youtube.com"
                                className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 placeholder-gray-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                value={domain}
                                onChange={(e) => setDomain(e.target.value)}
                            />
                        </div>
                    )}
                    {scope === 'category' && (
                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-300">Category</label>
                            <select
                                className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                            >
                                <option value="">Select a category</option>
                                {['work', 'social', 'entertainment', 'news', 'shopping', 'education', 'other'].map((c) => (
                                    <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                                ))}
                            </select>
                        </div>
                    )}

                    {/* Target */}
                    {isStreak ? (
                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-300">Streak Length (days)</label>
                            <input
                                type="number"
                                min="1"
                                placeholder="e.g. 7"
                                className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 placeholder-gray-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                value={targetDays}
                                onChange={(e) => setTargetDays(e.target.value)}
                            />
                        </div>
                    ) : (
                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-300">Target Duration</label>
                            <div className="flex gap-2">
                                <div className="relative flex-1">
                                    <input
                                        type="number"
                                        min="0"
                                        max="23"
                                        placeholder="0"
                                        className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 pr-10 text-sm text-gray-100 placeholder-gray-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        value={targetHours}
                                        onChange={(e) => setTargetHours(e.target.value)}
                                    />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500">h</span>
                                </div>
                                <div className="relative flex-1">
                                    <input
                                        type="number"
                                        min="0"
                                        max="59"
                                        placeholder="0"
                                        className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 pr-10 text-sm text-gray-100 placeholder-gray-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        value={targetMinutes}
                                        onChange={(e) => setTargetMinutes(e.target.value)}
                                    />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500">m</span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Date range */}
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-300">Starts On <span className="text-gray-500">(optional)</span></label>
                            <DatePickerInput
                                value={startsOn}
                                onChange={setStartsOn}
                                placeholder="Select start date"
                                maxDate={endsOn ? new Date(endsOn) : undefined}
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-300">Ends On <span className="text-gray-500">(optional)</span></label>
                            <DatePickerInput
                                value={endsOn}
                                onChange={setEndsOn}
                                placeholder="Select end date"
                                minDate={startsOn ? new Date(startsOn) : undefined}
                            />
                        </div>
                    </div>

                    {error && (
                        <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400">{error}</p>
                    )}

                    <div className="flex gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 rounded-lg border border-gray-700 px-4 py-2 text-sm font-medium text-gray-300 hover:bg-gray-800 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Goal'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
