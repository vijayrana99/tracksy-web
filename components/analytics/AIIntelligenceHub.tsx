'use client'

import React from 'react'
import {
    Brain,
    Sparkles,
    TrendingUp,
    Clock,
    CheckCircle,
    Rss,
    AlertTriangle,
    Trophy,
    BarChart3,
    Layers,
    MapPin
} from 'lucide-react'

export function AIIntelligenceHub() {
    return (
        <div className="space-y-10">

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <GlassCard className="group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full -mr-16 -mt-16 group-hover:bg-indigo-500/10 transition-colors"></div>
                    <div className="flex justify-between items-start mb-4">
                        <p className="text-gray-400 font-medium">Personalized Focus Score</p>
                        <Brain className="h-5 w-5 text-indigo-400" />
                    </div>
                    <div className="flex items-baseline gap-2 mb-2">
                        <h3 className="text-3xl font-bold text-white">88</h3>
                        <span className="text-sm font-bold text-gray-500">/100</span>
                    </div>
                    <div className="flex items-center gap-1 text-emerald-500 font-bold text-sm">
                        <TrendingUp className="h-4 w-4" />
                        <span>+5% from last week</span>
                    </div>
                </GlassCard>

                <GlassCard>
                    <div className="flex justify-between items-start mb-4">
                        <p className="text-gray-400 font-medium">Daily Active Average</p>
                        <Clock className="h-5 w-5 text-amber-500" />
                    </div>
                    <div className="flex items-baseline gap-2 mb-2">
                        <h3 className="text-3xl font-bold text-white">7.4</h3>
                        <span className="text-sm font-bold text-gray-500">hrs</span>
                    </div>
                    <div className="flex items-center gap-1 text-emerald-500 font-bold text-sm">
                        <TrendingUp className="h-4 w-4" />
                        <span>+12m vs yesterday</span>
                    </div>
                </GlassCard>

                <GlassCard>
                    <div className="flex justify-between items-start mb-4">
                        <p className="text-gray-400 font-medium">Weekly Growth</p>
                        <BarChart3 className="h-5 w-5 text-indigo-400" />
                    </div>
                    <div className="flex items-baseline gap-2 mb-2">
                        <h3 className="text-3xl font-bold text-white">+12%</h3>
                    </div>
                    <div className="flex items-center gap-1 text-emerald-500 font-bold text-sm">
                        <CheckCircle className="h-4 w-4" />
                        <span>Target reached</span>
                    </div>
                </GlassCard>
            </div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Insights Feed */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-bold text-white flex items-center gap-2">
                            <Rss className="h-4 w-4 text-indigo-500" />
                            AI Insights Feed
                        </h3>
                        <button className="text-indigo-400 text-sm font-bold hover:underline">Clear History</button>
                    </div>

                    {/* Insight Card 1 */}
                    <div className="bg-gradient-to-r from-indigo-500/10 to-transparent border border-indigo-500/20 rounded-2xl overflow-hidden hover:shadow-lg transition-all duration-300">
                        <div className="flex flex-col md:flex-row">
                            <div className="w-full md:w-48 h-48 md:h-auto bg-cover bg-center bg-[url('https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=400&q=80')]" />
                            <div className="p-6 flex-1">
                                <div className="flex justify-between items-start mb-2">
                                    <span className="px-2 py-1 bg-indigo-500/20 text-indigo-400 text-[10px] font-black uppercase rounded tracking-widest">Deep Work Peak</span>
                                    <span className="text-xs text-gray-500">2 hours ago</span>
                                </div>
                                <h4 className="text-base font-bold text-white mb-1">Morning Focus Detected</h4>
                                <p className="text-gray-400 text-xs leading-relaxed mb-4">Your attention span is 42% higher between 9:00 AM and 11:30 AM. AI suggests blocking this period for critical tasks tomorrow.</p>
                                <div className="flex gap-3">
                                    <button className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-indigo-500 transition-all">Schedule Focus Block</button>
                                    <button className="px-4 py-2 border border-gray-800 rounded-lg text-sm font-bold text-gray-300 hover:bg-gray-800 transition-all">Dismiss</button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Insight Card 2 */}
                    <GlassCard className="p-6 hover:shadow-md">
                        <div className="flex gap-4">
                            <div className="size-12 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500 shrink-0">
                                <AlertTriangle className="h-6 w-6" />
                            </div>
                            <div className="flex-1">
                                <div className="flex justify-between items-start mb-1">
                                    <h4 className="text-lg font-bold text-white">Context Switching Warning</h4>
                                    <span className="text-xs text-gray-500">Yesterday</span>
                                </div>
                                <p className="text-gray-400 text-sm mb-4">You switched between Communication and Development apps 18 times in 1 hour yesterday. This resulted in a 30% drop in productivity.</p>
                                <div className="flex gap-4">
                                    <div className="flex items-center gap-1 text-gray-500 text-xs font-medium">
                                        <span className="h-2 w-2 rounded-full bg-blue-500" /> Slack
                                    </div>
                                    <span className="text-gray-700">|</span>
                                    <div className="flex items-center gap-1 text-gray-500 text-xs font-medium">
                                        <span className="h-2 w-2 rounded-full bg-indigo-500" /> VS Code
                                    </div>
                                </div>
                            </div>
                        </div>
                    </GlassCard>

                    {/* Insight Card 3 */}
                    <div className="bg-gradient-to-r from-amber-500/10 to-transparent border border-amber-500/20 rounded-2xl p-6 relative overflow-hidden">
                        <div className="absolute -right-4 -bottom-4 opacity-10">
                            <Sparkles className="h-32 w-32 text-amber-500" />
                        </div>
                        <div className="flex gap-4 relative z-10">
                            <div className="size-12 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-lg shadow-amber-500/20">
                                <Trophy className="h-6 w-6" />
                            </div>
                            <div className="flex-1">
                                <h4 className="text-lg font-bold text-white mb-1">New Peak Performance Streak!</h4>
                                <p className="text-gray-400 text-sm mb-0">You've maintained an 80+ Focus Score for 5 consecutive work days. You are currently in the top 3% of users in your category.</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column: Behavior Patterns */}
                <div className="space-y-8">
                    <div>
                        <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                            <TrendingUp className="h-4 w-4 text-amber-500" />
                            Behavior Patterns
                        </h3>
                        <div className="space-y-4">
                            <PatternBox label="Top Productivity Time" value="10:00 AM - 12:30 PM" color="border-indigo-500" progress={85} />
                            <PatternBox label="Main Distraction Type" value="Social Media / News" subValue="Peaks after 4:00 PM" color="border-amber-500" />
                            <PatternBox label="Longest Session" value="Deep Work: 2h 14m" subValue="New personal record!" subColor="text-emerald-500" color="border-emerald-500" />
                        </div>
                    </div>

                    {/* AI Suggestions */}
                    <div>
                        <h3 className="text-md font-bold text-white mb-4 flex items-center gap-2">
                            <Layers className="h-5 w-5 text-indigo-500" />
                            AI Suggestions
                        </h3>
                        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
                            <p className="text-xs text-gray-500 mb-4 uppercase font-bold tracking-wider">Uncategorized Sites Detected</p>
                            <div className="space-y-3">
                                <SuggestionItem name="Loom.com" initial="L" tag="Dev" />
                                <SuggestionItem name="Dribbble.com" initial="D" tag="Design" tagColor="bg-amber-500/20 text-amber-500" />
                            </div>
                        </div>
                    </div>

                    {/* Workspace Pulse */}
                    <div className="rounded-2xl overflow-hidden border border-gray-800 h-48 relative">
                        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?auto=format&fit=crop&w=400&q=80')] bg-cover bg-center" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex items-end p-4">
                            <div>
                                <p className="text-white text-xs font-bold uppercase tracking-widest opacity-80 flex items-center gap-1">
                                    <MapPin className="h-3 w-3" /> Workspace Pulse
                                </p>
                                <p className="text-white font-bold">San Francisco, CA</p>
                                <p className="text-emerald-400 text-[10px] font-bold">Ideal humidity & light for focus</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

function GlassCard({ children, className = '' }: { children: React.ReactNode, className?: string }) {
    return (
        <div className={`relative overflow-hidden bg-gray-900/50 backdrop-blur-md border border-indigo-500/10 p-6 rounded-2xl ${className}`}>
            {children}
        </div>
    )
}

function PatternBox({ label, value, subValue, subColor = 'text-gray-500', color, progress }: { label: string, value: string, subValue?: string, subColor?: string, color: string, progress?: number }) {
    return (
        <GlassCard className={`p-4 border-l-4 ${color}`}>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1">{label}</p>
            <p className="text-lg font-bold text-gray-100">{value}</p>
            {subValue && <p className={`text-sm font-bold mt-1 ${subColor}`}>{subValue}</p>}
            {progress !== undefined && (
                <div className="w-full bg-gray-800 h-1.5 rounded-full mt-3">
                    <div className="bg-indigo-500 h-full rounded-full" style={{ width: `${progress}%` }}></div>
                </div>
            )}
        </GlassCard>
    )
}

function SuggestionItem({ name, initial, tag, tagColor = 'bg-indigo-500/20 text-indigo-400' }: { name: string, initial: string, tag: string, tagColor?: string }) {
    return (
        <div className="flex items-center justify-between group">
            <div className="flex items-center gap-3">
                <div className="size-8 rounded bg-gray-800 flex items-center justify-center text-xs font-bold text-gray-300">{initial}</div>
                <span className="text-sm font-medium text-gray-300">{name}</span>
            </div>
            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button tabIndex={-1} className={`text-[10px] ${tagColor} px-2 py-1 rounded-md font-bold`}>{tag}</button>
                <button tabIndex={-1} className="text-[10px] bg-gray-800 text-gray-400 px-2 py-1 rounded-md font-bold">Ignore</button>
            </div>
        </div>
    )
}
