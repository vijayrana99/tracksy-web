'use client'

import { useState, useEffect, useCallback } from 'react'
import { Plus, Clock, Shield, AlertCircle, CheckCircle2 } from 'lucide-react'
import { FocusBlockModal } from '@/components/focus/FocusBlockModal'

export default function FocusPage() {
    const [blocks, setBlocks] = useState<any[]>([])
    const [activeBlock, setActiveBlock] = useState<any>(null)
    const [intentText, setIntentText] = useState('')
    const [loading, setLoading] = useState(true)
    const [modalOpen, setModalOpen] = useState(false)

    const fetchData = useCallback(async () => {
        try {
            const [blocksRes, settingsRes] = await Promise.all([
                fetch('/api/focus/blocks'),
                fetch('/api/settings')
            ])
            if (blocksRes.ok && settingsRes.ok) {
                const blocksData = await blocksRes.json()
                const settingsData = await settingsRes.json()
                setBlocks(blocksData.blocks)
                setActiveBlock(settingsData.activeFocusBlock)
            }
        } catch (err) {
            console.error('Failed to fetch focus data:', err)
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => { fetchData() }, [fetchData])

    const handleStartQuickSession = async () => {
        if (!intentText.trim()) return

        try {
            const now = new Date()
            const end = new Date(now.getTime() + 25 * 60 * 1000)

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
        }
    }

    if (loading) {
        return <div className="p-8 text-gray-400">Loading focus blocks...</div>
    }

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-gray-100">Focus Mode</h2>
                    <p className="text-gray-400">Schedule deep work sessions and block distractions.</p>
                </div>
                <button
                    onClick={() => setModalOpen(true)}
                    className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 transition-colors"
                >
                    <Plus className="h-4 w-4" />
                    Schedule Block
                </button>
            </div>

            {activeBlock ? (
                <div className="rounded-xl border border-indigo-500/50 bg-indigo-500/10 p-6">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="rounded-full bg-indigo-500 p-3 text-white animate-pulse">
                                <Shield className="h-6 w-6" />
                            </div>
                            <div>
                                <h3 className="text-xl font-bold text-gray-100">Active Focus Session</h3>
                                <p className="text-indigo-300">
                                    {activeBlock.intentText ? (
                                        <>Working on: <span className="text-white font-medium">&ldquo;{activeBlock.intentText}&rdquo;</span></>
                                    ) : (
                                        `"${activeBlock.label || 'Deep Work'}" is in progress.`
                                    )}
                                </p>
                            </div>
                        </div>
                        <div className="text-right">
                            <p className="text-sm font-medium text-indigo-300">Ending in</p>
                            <p className="text-2xl font-mono font-bold text-gray-100">
                                {Math.max(0, Math.floor((new Date(activeBlock.scheduledEnd).getTime() - Date.now()) / 60000))}m
                            </p>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="rounded-xl border border-gray-800 bg-gray-900 p-8 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-800 text-gray-400">
                        <Clock className="h-6 w-6" />
                    </div>
                    <h3 className="mt-4 text-lg font-medium text-gray-100">No active focus session</h3>
                    <p className="mt-2 text-gray-400 max-w-sm mx-auto">Setting a clear intent increases your chances of success. What are you working on?</p>

                    <div className="mt-6 max-w-md mx-auto">
                        <input
                            id="intentInput"
                            type="text"
                            placeholder="e.g. Finish the design report..."
                            className="w-full rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-gray-100 placeholder-gray-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-medium"
                            value={intentText}
                            onChange={(e) => setIntentText(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleStartQuickSession()}
                        />
                        <button
                            id="startFocusBtn"
                            onClick={handleStartQuickSession}
                            disabled={!intentText.trim()}
                            className="mt-4 w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-indigo-500/20"
                        >
                            Start 25m Focus Session
                        </button>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
                <div className="lg:col-span-2 space-y-6">
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-medium text-gray-100">Upcoming Blocks</h3>
                        <button
                            onClick={() => setModalOpen(true)}
                            className="flex items-center gap-1.5 rounded-lg border border-gray-700 px-3 py-1.5 text-xs font-medium text-gray-400 hover:bg-gray-800 hover:text-gray-200 transition-colors"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            Add Block
                        </button>
                    </div>
                    <div className="rounded-xl border border-gray-800 bg-gray-900 divide-y divide-gray-800">
                        {blocks.filter(b => new Date(b.scheduledStart) > new Date()).length === 0 ? (
                            <div className="p-8 text-center">
                                <p className="text-gray-500 italic mb-3">No sessions scheduled for later.</p>
                                <button
                                    onClick={() => setModalOpen(true)}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600/20 px-3 py-2 text-sm font-medium text-indigo-400 hover:bg-indigo-600/30 transition-colors"
                                >
                                    <Plus className="h-4 w-4" />
                                    Schedule a block
                                </button>
                            </div>
                        ) : (
                            blocks.filter(b => new Date(b.scheduledStart) > new Date()).map(block => (
                                <div key={block.id} className="flex items-center justify-between px-6 py-4">
                                    <div className="flex items-center gap-4">
                                        <div className="h-10 w-10 rounded-lg bg-gray-800 flex items-center justify-center text-gray-400">
                                            <Clock className="h-5 w-5" />
                                        </div>
                                        <div>
                                            <h4 className="font-medium text-gray-200">{block.label || 'Untitled Block'}</h4>
                                            <p className="text-xs text-gray-500">
                                                {new Date(block.scheduledStart).toLocaleDateString()} @ {new Date(block.scheduledStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </p>
                                        </div>
                                    </div>
                                    <span className="text-xs text-gray-400">
                                        {Math.floor((new Date(block.scheduledEnd).getTime() - new Date(block.scheduledStart).getTime()) / 60000)} min
                                    </span>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div className="space-y-6">
                    <h3 className="text-lg font-medium text-gray-100">Recent Adherence</h3>
                    <div className="rounded-xl border border-gray-800 bg-gray-900 p-6 space-y-4">
                        {blocks.filter(b => b.adherenceScore !== null).slice(0, 5).length === 0 ? (
                            <p className="text-sm text-gray-500 italic">Complete sessions to see stats.</p>
                        ) : (
                            blocks.filter(b => b.adherenceScore !== null).slice(0, 5).map(block => (
                                <div key={block.id} className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        {block.adherenceScore >= 90 ? (
                                            <CheckCircle2 className="h-4 w-4 text-green-500" />
                                        ) : (
                                            <AlertCircle className="h-4 w-4 text-yellow-500" />
                                        )}
                                        <span className="text-sm text-gray-300 truncate max-w-[120px]">{block.label || 'Focus'}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="h-1.5 w-16 rounded-full bg-gray-800 overflow-hidden">
                                            <div className="h-full bg-indigo-500" style={{ width: `${block.adherenceScore}%` }} />
                                        </div>
                                        <span className="text-xs font-mono text-gray-400">{block.adherenceScore}%</span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            <FocusBlockModal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                onSuccess={fetchData}
            />
        </div>
    )
}
