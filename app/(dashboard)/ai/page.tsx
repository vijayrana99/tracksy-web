'use client'

import { useState, useEffect } from 'react'
import { Sparkles, Brain, History, ExternalLink, Bookmark, Clock, Activity } from 'lucide-react'
import WellbeingChart from '@/components/wellbeing/WellbeingChart'
import CheckinWidget from '@/components/wellbeing/CheckinWidget'
import { getDateRange, getDefaultDateRange } from '@/lib/utils/date-range'

export default function AIInsightsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
    const [params, setParams] = useState<{ range?: string }>({})
    const [insights, setInsights] = useState<any[]>([])
    const [suggestions, setSuggestions] = useState<any[]>([])
    const [checkins, setCheckins] = useState<any[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        searchParams.then(setParams)
    }, [searchParams])

    const dateRange = params.range || getDefaultDateRange()

    useEffect(() => {
        async function fetchData() {
            try {
                const { from, to } = getDateRange(dateRange)
                const [insightsRes, suggestionsRes, checkinsRes] = await Promise.all([
                    fetch('/api/ai/insights'),
                    fetch('/api/ai/suggestions'),
                    fetch(`/api/wellbeing/checkins?from=${from}&to=${to}`)
                ])
                if (insightsRes.ok && suggestionsRes.ok && checkinsRes.ok) {
                    const insightsData = await insightsRes.json()
                    const suggestionsData = await suggestionsRes.json()
                    const checkinsData = await checkinsRes.json()
                    setInsights(insightsData.insights)
                    setSuggestions(suggestionsData.suggestions)
                    setCheckins(checkinsData.checkins)
                }
            } catch (err) {
                console.error('Failed to fetch AI data:', err)
            } finally {
                setLoading(false)
            }
        }
        fetchData()
    }, [dateRange])

    const handleCheckinSuccess = () => {
        const { from, to } = getDateRange(dateRange)
        fetch(`/api/wellbeing/checkins?from=${from}&to=${to}`)
            .then(res => res.json())
            .then(data => setCheckins(data.checkins))
    }


    if (loading) {
        return <div className="p-8 text-gray-400">Loading AI insights...</div>
    }

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-gray-100 flex items-center gap-2">
                        AI Hub <Sparkles className="h-5 w-5 text-blue-400" />
                    </h2>
                    <p className="text-gray-400">Discover your productivity patterns and AI-driven behavior insights.</p>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
                <div className="lg:col-span-2 space-y-8">
                    <section>
                        <WellbeingChart data={checkins} />
                    </section>

                    <section className="space-y-4">
                        <h3 className="text-lg font-medium text-gray-100 flex items-center gap-2">
                            <Brain className="h-5 w-5 text-purple-400" /> Recent Insights
                        </h3>
                        <div className="grid gap-4">
                            {insights.length === 0 ? (
                                <div className="rounded-xl border border-gray-800 bg-gray-900 p-8 text-center text-gray-500">
                                    Insights are generated weekly based on your activity.
                                </div>
                            ) : (
                                insights.map(insight => (
                                    <div key={insight.id} className="rounded-xl border border-gray-800 bg-gray-900 p-6 hover:border-gray-700 transition-colors">
                                        <div className="flex items-start justify-between">
                                            <div className="space-y-1">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-xs font-semibold text-blue-400 uppercase tracking-wider">{insight.insightType}</span>
                                                    <span className="text-xs text-gray-500">• {new Date(insight.generatedAt).toLocaleDateString()}</span>
                                                </div>
                                                <h4 className="text-lg font-bold text-gray-100">{insight.title}</h4>
                                                <p className="text-gray-400 text-sm leading-relaxed">{insight.body}</p>
                                            </div>
                                            <div className="flex gap-2">
                                                <button className="rounded-lg p-2 text-gray-500 hover:bg-gray-800 hover:text-gray-200 transition-colors">
                                                    <Bookmark className="h-4 w-4" />
                                                </button>
                                                <button className="rounded-lg p-2 text-gray-500 hover:bg-gray-800 hover:text-gray-200 transition-colors">
                                                    <ExternalLink className="h-4 w-4" />
                                                </button>
                                            </div>
                                        </div>
                                        {insight.metricValue && (
                                            <div className="mt-4 flex items-center gap-2 bg-gray-800/50 rounded-lg px-3 py-2 w-fit">
                                                <span className="text-lg font-bold text-gray-200">{insight.metricValue}</span>
                                                <span className="text-xs text-gray-500">{insight.metricUnit}</span>
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </section>
                </div>

                <div className="space-y-8">
                    <section>
                        <CheckinWidget onSuccess={handleCheckinSuccess} />
                    </section>

                    <section className="space-y-4">
                        <h3 className="text-lg font-medium text-gray-100 flex items-center gap-2">
                            <History className="h-5 w-5 text-green-400" /> Suggestion History
                        </h3>
                        <div className="rounded-xl border border-gray-800 bg-gray-900 divide-y divide-gray-800">
                            {suggestions.length === 0 ? (
                                <div className="p-6 text-center text-xs text-gray-500">No suggestions yet.</div>
                            ) : (
                                suggestions.map(s => (
                                    <div key={s.id} className="px-4 py-3 flex items-start gap-3">
                                        <div className="mt-1 rounded-full bg-gray-800 p-1.5 text-gray-400">
                                            <Clock className="h-3 w-3" />
                                        </div>
                                        <div className="space-y-0.5">
                                            <p className="text-sm font-medium text-gray-300 line-clamp-1">{s.title}</p>
                                            <p className="text-xs text-gray-500">{new Date(s.generatedAt).toLocaleDateString()}</p>
                                            <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ${s.status === 'accepted' ? 'text-green-500 bg-green-500/10' :
                                                s.status === 'dismissed' ? 'text-gray-500 bg-gray-500/10' :
                                                    'text-blue-500 bg-blue-500/10'
                                                }`}>
                                                {s.status}
                                            </span>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </section>

                    <section className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-6 space-y-4">
                        <div className="flex items-center gap-2 text-blue-400">
                            <Brain className="h-5 w-5" />
                            <h3 className="font-semibold">Behaviour Profile</h3>
                        </div>
                        <p className="text-sm text-gray-400">AI is still learning your digital habits. Check back after a full week of activity to see your "Productivity Persona".</p>
                        <div className="h-2 w-full bg-gray-800 rounded-full overflow-hidden">
                            <div className="h-full bg-blue-500 animate-pulse" style={{ width: '40%' }} />
                        </div>
                        <p className="text-[10px] text-gray-600 uppercase tracking-widest text-right">40% analysed</p>
                    </section>
                </div>
            </div>
        </div>
    )
}
