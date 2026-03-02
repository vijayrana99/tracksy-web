'use client'

import { useState } from 'react'
import { X } from 'lucide-react'

interface FocusBlockModalProps {
    isOpen: boolean
    onClose: () => void
    onSuccess: () => void
}

const RECURRENCE_OPTIONS = [
    { value: 'none', label: 'One-time' },
    { value: 'daily', label: 'Every day' },
    { value: 'weekdays', label: 'Weekdays (Mon–Fri)' },
    { value: 'weekly', label: 'Weekly (same day)' },
]

const CATEGORY_OPTIONS = [
    'social', 'entertainment', 'news', 'shopping',
]

export function FocusBlockModal({ isOpen, onClose, onSuccess }: FocusBlockModalProps) {
    const now = new Date()
    // Default: starts 5 min from now, ends 30 min later
    const defaultStart = new Date(now.getTime() + 5 * 60 * 1000)
    const defaultEnd = new Date(now.getTime() + 35 * 60 * 1000)
    const toLocalDateTimeInput = (d: Date) =>
        new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)

    const [label, setLabel] = useState('')
    const [scheduledStart, setScheduledStart] = useState(toLocalDateTimeInput(defaultStart))
    const [scheduledEnd, setScheduledEnd] = useState(toLocalDateTimeInput(defaultEnd))
    const [recurrence, setRecurrence] = useState('none')
    const [blockedCategories, setBlockedCategories] = useState<string[]>([])
    const [blockedDomains, setBlockedDomains] = useState('')
    const [error, setError] = useState('')
    const [submitting, setSubmitting] = useState(false)

    if (!isOpen) return null

    const toggleCategory = (cat: string) => {
        setBlockedCategories((prev) =>
            prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
        )
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')

        const start = new Date(scheduledStart)
        const end = new Date(scheduledEnd)

        if (end <= start) {
            setError('End time must be after start time.')
            return
        }

        const domainsArray = blockedDomains
            .split(',')
            .map((d) => d.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0])
            .filter(Boolean)

        setSubmitting(true)
        try {
            const res = await fetch('/api/focus/blocks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    label: label.trim() || undefined,
                    scheduledStart: start.toISOString(),
                    scheduledEnd: end.toISOString(),
                    recurrence,
                    blockedCategories: blockedCategories.length ? blockedCategories : undefined,
                    blockedDomains: domainsArray.length ? domainsArray : undefined,
                }),
            })

            if (!res.ok) {
                const data = await res.json().catch(() => ({}))
                setError(data.error || 'Failed to schedule block. Please try again.')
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
                    <h2 className="text-lg font-semibold text-gray-100">Schedule Focus Block</h2>
                    <button onClick={onClose} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-800 hover:text-gray-100 transition-colors">
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-4 p-6">
                    {/* Label */}
                    <div>
                        <label className="mb-1 block text-sm font-medium text-gray-300">Label <span className="text-gray-500">(optional)</span></label>
                        <input
                            type="text"
                            placeholder="e.g. Morning deep work"
                            className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 placeholder-gray-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            value={label}
                            onChange={(e) => setLabel(e.target.value)}
                            maxLength={100}
                        />
                    </div>

                    {/* Start / End */}
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-300">Start</label>
                            <input
                                type="datetime-local"
                                className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                value={scheduledStart}
                                onChange={(e) => setScheduledStart(e.target.value)}
                                required
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-300">End</label>
                            <input
                                type="datetime-local"
                                className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                value={scheduledEnd}
                                onChange={(e) => setScheduledEnd(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    {/* Recurrence */}
                    <div>
                        <label className="mb-1 block text-sm font-medium text-gray-300">Repeat</label>
                        <select
                            className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            value={recurrence}
                            onChange={(e) => setRecurrence(e.target.value)}
                        >
                            {RECURRENCE_OPTIONS.map((r) => (
                                <option key={r.value} value={r.value}>{r.label}</option>
                            ))}
                        </select>
                    </div>

                    {/* Blocked Categories */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-300">
                            Block Categories <span className="text-gray-500">(during this block)</span>
                        </label>
                        <div className="flex flex-wrap gap-2">
                            {CATEGORY_OPTIONS.map((cat) => (
                                <button
                                    key={cat}
                                    type="button"
                                    onClick={() => toggleCategory(cat)}
                                    className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${blockedCategories.includes(cat)
                                        ? 'bg-indigo-600 text-white'
                                        : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-gray-200'
                                        }`}
                                >
                                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Blocked Domains */}
                    <div>
                        <label className="mb-1 block text-sm font-medium text-gray-300">
                            Block Domains <span className="text-gray-500">(comma-separated)</span>
                        </label>
                        <input
                            type="text"
                            placeholder="e.g. youtube.com, twitter.com"
                            className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 placeholder-gray-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            value={blockedDomains}
                            onChange={(e) => setBlockedDomains(e.target.value)}
                        />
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
                            className="flex-1 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            {submitting ? 'Scheduling...' : 'Schedule Block'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
