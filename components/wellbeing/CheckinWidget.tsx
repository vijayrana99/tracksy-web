'use client'

import { useState } from 'react'
import { Smile, Frown, Meh, Zap, BatteryLow, BatteryFull, AlertCircle } from 'lucide-react'

interface CheckinWidgetProps {
    onSuccess?: () => void
}

export default function CheckinWidget({ onSuccess }: CheckinWidgetProps) {
    const [mood, setMood] = useState<number | null>(null)
    const [energy, setEnergy] = useState<number | null>(null)
    const [stress, setStress] = useState<number | null>(null)
    const [submitting, setSubmitting] = useState(false)

    const handleSubmit = async () => {
        if (mood === null || energy === null || stress === null) return

        setSubmitting(true)
        try {
            const res = await fetch('/api/wellbeing/checkins', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mood, energy, stress, notes: '' })
            })

            if (res.ok) {
                setMood(null)
                setEnergy(null)
                setStress(null)
                onSuccess?.()
            }
        } catch (err) {
            console.error('Failed to submit check-in:', err)
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div className="rounded-xl border border-gray-800 bg-gray-900 p-6 space-y-6">
            <h3 className="text-lg font-medium text-gray-100">How are you feeling?</h3>

            <div className="space-y-4">
                <div>
                    <p className="text-sm text-gray-400 mb-2">Mood</p>
                    <div className="flex gap-4">
                        {[1, 2, 3].map((val) => (
                            <button
                                key={val}
                                onClick={() => setMood(val)}
                                className={`flex-1 flex flex-col items-center gap-2 p-3 rounded-lg border transition-all ${mood === val ? 'bg-indigo-500/10 border-indigo-500 text-indigo-400' : 'bg-gray-800 border-gray-700 text-gray-400 hover:border-gray-600'
                                    }`}
                            >
                                {val === 1 ? <Frown className="h-6 w-6" /> : val === 2 ? <Meh className="h-6 w-6" /> : <Smile className="h-6 w-6" />}
                                <span className="text-xs">{val === 1 ? 'Low' : val === 2 ? 'Neutral' : 'High'}</span>
                            </button>
                        ))}
                    </div>
                </div>

                <div>
                    <p className="text-sm text-gray-400 mb-2">Energy</p>
                    <div className="flex gap-4">
                        {[1, 2, 3].map((val) => (
                            <button
                                key={val}
                                onClick={() => setEnergy(val)}
                                className={`flex-1 flex flex-col items-center gap-2 p-3 rounded-lg border transition-all ${energy === val ? 'bg-indigo-500/10 border-indigo-500 text-indigo-400' : 'bg-gray-800 border-gray-700 text-gray-400 hover:border-gray-600'
                                    }`}
                            >
                                {val === 1 ? <BatteryLow className="h-6 w-6" /> : val === 2 ? <Zap className="h-6 w-6" /> : <BatteryFull className="h-6 w-6" />}
                                <span className="text-xs">{val === 1 ? 'Tired' : val === 2 ? 'Normal' : 'High'}</span>
                            </button>
                        ))}
                    </div>
                </div>

                <div>
                    <p className="text-sm text-gray-400 mb-2">Stress</p>
                    <div className="flex gap-4">
                        {[1, 2, 3].map((val) => (
                            <button
                                key={val}
                                onClick={() => setStress(val)}
                                className={`flex-1 flex flex-col items-center gap-2 p-3 rounded-lg border transition-all ${stress === val ? 'bg-indigo-500/10 border-indigo-500 text-indigo-400' : 'bg-gray-800 border-gray-700 text-gray-400 hover:border-gray-600'
                                    }`}
                            >
                                {val === 1 ? <Smile className="h-6 w-6" /> : val === 2 ? <Meh className="h-6 w-6" /> : <AlertCircle className="h-6 w-6" />}
                                <span className="text-xs">{val === 1 ? 'Calm' : val === 2 ? 'Moderate' : 'Stressed'}</span>
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <button
                onClick={handleSubmit}
                disabled={mood === null || energy === null || stress === null || submitting}
                className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
                {submitting ? 'Submitting...' : 'Submit Check-in'}
            </button>
        </div>
    )
}
