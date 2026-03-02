'use client'

import { useState, useEffect } from 'react'
import { Brain, Shield, Activity, BarChart3, Save } from 'lucide-react'

export default function AISettingsPage() {
    const [preferences, setPreferences] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

    useEffect(() => {
        fetchData()
    }, [])

    const fetchData = async () => {
        try {
            const res = await fetch('/api/settings')
            if (res.ok) {
                const data = await res.json()
                setPreferences(data.preferences)
            }
        } catch (err) {
            console.error('Failed to fetch settings:', err)
        } finally {
            setLoading(false)
        }
    }

    const handleToggle = (key: string) => {
        setPreferences({ ...preferences, [key]: !preferences[key] })
    }

    const handleSave = async () => {
        setSaving(true)
        setMessage(null)
        try {
            const res = await fetch('/api/settings', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ preferences })
            })

            if (res.ok) {
                setMessage({ type: 'success', text: 'Settings saved successfully' })
            } else {
                setMessage({ type: 'error', text: 'Failed to save settings' })
            }
        } catch (err) {
            setMessage({ type: 'error', text: 'An error occurred' })
        } finally {
            setSaving(false)
        }
    }

    if (loading) return <div className="p-8 text-gray-400">Loading settings...</div>

    return (
        <div className="max-w-4xl space-y-8">
            <div>
                <h1 className="text-2xl font-bold text-white">AI & Privacy Settings</h1>
                <p className="text-gray-400">Configure how Tracksy AI helps you stay focused.</p>
            </div>

            {message && (
                <div className={`p-4 rounded-lg border ${message.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-400' : 'bg-red-500/10 border-red-500/50 text-red-400'}`}>
                    {message.text}
                </div>
            )}

            <div className="space-y-6">
                <section className="rounded-xl border border-gray-800 bg-gray-900 p-6 space-y-4">
                    <div className="flex items-start justify-between">
                        <div className="flex gap-4">
                            <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
                                <Brain className="h-6 w-6" />
                            </div>
                            <div>
                                <h3 className="font-medium text-white text-lg">AI Suggestions</h3>
                                <p className="text-gray-400 text-sm">Real-time focus nudges and smart reminders based on your activity.</p>
                            </div>
                        </div>
                        <button
                            onClick={() => handleToggle('aiSuggestionsEnabled')}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${preferences.aiSuggestionsEnabled ? 'bg-indigo-600' : 'bg-gray-700'}`}
                        >
                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${preferences.aiSuggestionsEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
                        </button>
                    </div>
                </section>

                <section className="rounded-xl border border-gray-800 bg-gray-900 p-6 space-y-4">
                    <div className="flex items-start justify-between">
                        <div className="flex gap-4">
                            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
                                <Shield className="h-6 w-6" />
                            </div>
                            <div>
                                <h3 className="font-medium text-white text-lg">Page-Level Tracking</h3>
                                <p className="text-gray-400 text-sm">Classify web activity locally for deeper behavioral insights. Raw URLs are never synced.</p>
                            </div>
                        </div>
                        <button
                            onClick={() => handleToggle('pageLevelTrackingEnabled')}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${preferences.pageLevelTrackingEnabled ? 'bg-blue-600' : 'bg-gray-700'}`}
                        >
                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${preferences.pageLevelTrackingEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
                        </button>
                    </div>
                </section>

                <section className="rounded-xl border border-gray-800 bg-gray-900 p-6 space-y-4">
                    <div className="flex items-start justify-between">
                        <div className="flex gap-4">
                            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
                                <Activity className="h-6 w-6" />
                            </div>
                            <div>
                                <h3 className="font-medium text-white text-lg">Wellbeing Check-ins</h3>
                                <p className="text-gray-400 text-sm">Prompt for mood and energy levels to correlate productivity with wellbeing.</p>
                            </div>
                        </div>
                        <button
                            onClick={() => handleToggle('wellbeingEnabled')}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${preferences.wellbeingEnabled ? 'bg-emerald-600' : 'bg-gray-700'}`}
                        >
                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${preferences.wellbeingEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
                        </button>
                    </div>
                </section>

                <section className="rounded-xl border border-gray-800 bg-gray-900 p-6 space-y-4">
                    <div className="flex items-start justify-between">
                        <div className="flex gap-4">
                            <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400">
                                <BarChart3 className="h-6 w-6" />
                            </div>
                            <div>
                                <h3 className="font-medium text-white text-lg">Advanced Insights</h3>
                                <p className="text-gray-400 text-sm">Enable weekly behavioral analysis and goal optimization suggestions.</p>
                            </div>
                        </div>
                        <button
                            onClick={() => handleToggle('goalsDashboardVisible')}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${preferences.goalsDashboardVisible ? 'bg-purple-600' : 'bg-gray-700'}`}
                        >
                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${preferences.goalsDashboardVisible ? 'translate-x-6' : 'translate-x-1'}`} />
                        </button>
                    </div>
                </section>
            </div>

            <div className="flex justify-end pt-4">
                <button
                    onClick={handleSave}
                    disabled={saving}
                    className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-500 transition-all disabled:opacity-50"
                >
                    <Save className="h-5 w-5" />
                    {saving ? 'Saving...' : 'Save Settings'}
                </button>
            </div>
        </div>
    )
}
