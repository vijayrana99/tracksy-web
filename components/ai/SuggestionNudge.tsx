'use client'

import { useState, useEffect } from 'react'
import { Sparkles, X, Bell, Zap, Clock } from 'lucide-react'

export function SuggestionNudge() {
    const [suggestion, setSuggestion] = useState<any>(null)
    const [visible, setVisible] = useState(false)

    useEffect(() => {
        async function checkSuggestions() {
            try {
                const res = await fetch('/api/ai/suggestions?status=pending&limit=1')
                if (res.ok) {
                    const data = await res.json()
                    if (data.suggestions && data.suggestions.length > 0) {
                        setSuggestion(data.suggestions[0])
                        setVisible(true)
                    }
                }
            } catch (err) {
                console.error('Failed to check suggestions:', err)
            }
        }

        checkSuggestions()
        // Check every 60 seconds
        const interval = setInterval(checkSuggestions, 60000)
        return () => clearInterval(interval)
    }, [])

    const handleAction = async (outcome: string, snoozeHours?: number) => {
        if (!suggestion) return
        try {
            const res = await fetch(`/api/ai/suggestions/${suggestion.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ outcome, snoozeHours })
            })
            if (res.ok) {
                setVisible(false)
                setSuggestion(null)
            }
        } catch (err) {
            console.error('Failed to update suggestion:', err)
        }
    }

    if (!visible || !suggestion) return null

    return (
        <div className="fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-5 duration-300">
            <div className="w-96 rounded-2xl border border-blue-500/30 bg-gray-900 p-5 shadow-2xl backdrop-blur-xl">
                <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-blue-400">
                        <Sparkles className="h-3 w-3" />
                        AI Suggestion
                    </div>
                    <button
                        onClick={() => handleAction('dismissed')}
                        className="rounded-lg p-1 text-gray-500 hover:bg-gray-800 hover:text-gray-300 transition-colors"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="mt-4 space-y-2">
                    <h4 className="text-sm font-bold text-gray-100">{suggestion.title}</h4>
                    <p className="text-sm leading-relaxed text-gray-400">
                        {suggestion.body}
                    </p>
                </div>

                <div className="mt-6 flex flex-wrap gap-2">
                    {suggestion.ctaAction && (
                        <button
                            onClick={() => handleAction('accepted')}
                            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-500 transition-all active:scale-95"
                        >
                            <Zap className="h-3 w-3" />
                            {suggestion.ctaText || 'Apply Now'}
                        </button>
                    )}
                    <button
                        onClick={() => handleAction('snoozed', 1)}
                        className="flex items-center gap-2 rounded-lg bg-gray-800 px-3 py-2 text-xs font-medium text-gray-300 hover:bg-gray-700 transition-all"
                    >
                        <Clock className="h-3 w-3" />
                        Snooze 1h
                    </button>
                    <button
                        onClick={() => handleAction('dismissed')}
                        className="rounded-lg border border-gray-800 px-3 py-2 text-xs font-medium text-gray-500 hover:border-gray-700 hover:text-gray-300 transition-all"
                    >
                        Not now
                    </button>
                </div>
            </div>
        </div>
    )
}
