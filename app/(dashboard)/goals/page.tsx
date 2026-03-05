'use client'

import { useState, useEffect, useCallback } from 'react'
import { Plus, Target, Award, ArrowUpRight, Trash2, Pencil } from 'lucide-react'
import { GoalForm } from '@/components/goals/GoalForm'
import { getDateRange, getDefaultDateRange } from '@/lib/utils/date-range'

export default function GoalsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
    const [params, setParams] = useState<{ range?: string }>({})
    const [goals, setGoals] = useState<any[]>([])
    const [progress, setProgress] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [formOpen, setFormOpen] = useState(false)
    const [editGoal, setEditGoal] = useState<any | null>(null)

    useEffect(() => {
        searchParams.then(setParams)
    }, [searchParams])

    const dateRange = params.range || getDefaultDateRange()

    const fetchData = useCallback(async () => {
        try {
            const { from, to } = getDateRange(dateRange)
            const [goalsRes, progressRes] = await Promise.all([
                fetch('/api/goals'),
                fetch(`/api/goals/progress?from=${from}&to=${to}`)
            ])
            if (goalsRes.ok && progressRes.ok) {
                const goalsData = await goalsRes.json()
                const progressData = await progressRes.json()
                setGoals(goalsData.goals)
                setProgress(progressData.progress)
            }
        } catch (err) {
            console.error('Failed to fetch goals:', err)
        } finally {
            setLoading(false)
        }
    }, [dateRange])

    useEffect(() => { fetchData() }, [fetchData])

    const deleteGoal = async (id: string) => {
        if (!confirm('Are you sure you want to delete this goal?')) return
        try {
            const res = await fetch(`/api/goals/${id}`, { method: 'DELETE' })
            if (res.ok) {
                setGoals(goals.filter(g => g.id !== id))
            }
        } catch (err) {
            console.error('Failed to delete goal:', err)
        }
    }

    const openCreate = () => {
        setEditGoal(null)
        setFormOpen(true)
    }

    const openEdit = (goal: any) => {
        setEditGoal(goal)
        setFormOpen(true)
    }

    const formatSeconds = (s: number) => {
        const h = Math.floor(s / 3600)
        const m = Math.floor((s % 3600) / 60)
        if (h > 0) return `${h}h ${m}m`
        return `${m}m`
    }

    if (loading) {
        return <div className="p-8 text-gray-400">Loading goals...</div>
    }

    const metCount = progress.filter(p => p.isMet).length
    const totalCount = progress.length

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-gray-100">Your Goals</h2>
                    <p className="text-gray-400">Track and manage your productivity targets.</p>
                </div>
                <button
                    onClick={openCreate}
                    className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 transition-colors"
                >
                    <Plus className="h-4 w-4" />
                    Create Goal
                </button>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-gray-800 bg-gray-900 p-6">
                    <div className="flex items-center gap-4">
                        <div className="rounded-lg bg-blue-500/10 p-2 text-blue-500">
                            <Target className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-gray-400">Success Rate</p>
                            <h3 className="text-2xl font-bold text-gray-100">
                                {totalCount > 0 ? Math.round((metCount / totalCount) * 100) : 0}%
                            </h3>
                        </div>
                    </div>
                </div>
                <div className="rounded-xl border border-gray-800 bg-gray-900 p-6">
                    <div className="flex items-center gap-4">
                        <div className="rounded-lg bg-purple-500/10 p-2 text-purple-500">
                            <Award className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-gray-400">Goals Met</p>
                            <h3 className="text-2xl font-bold text-gray-100">{metCount}</h3>
                        </div>
                    </div>
                </div>
                <div className="rounded-xl border border-gray-800 bg-gray-900 p-6">
                    <div className="flex items-center gap-4">
                        <div className="rounded-lg bg-green-500/10 p-2 text-green-500">
                            <ArrowUpRight className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-gray-400">Active Goals</p>
                            <h3 className="text-2xl font-bold text-gray-100">{goals.length}</h3>
                        </div>
                    </div>
                </div>
            </div>

            <div className="rounded-xl border border-gray-800 bg-gray-900 overflow-hidden">
                <div className="border-b border-gray-800 bg-gray-900/50 px-6 py-4">
                    <h3 className="text-lg font-medium text-gray-100">Active Goals</h3>
                </div>
                <div className="divide-y divide-gray-800">
                    {goals.length === 0 ? (
                        <div className="p-8 text-center">
                            <p className="text-gray-500 mb-3">No active goals. Create one to start tracking!</p>
                            <button
                                onClick={openCreate}
                                className="inline-flex items-center gap-2 rounded-lg bg-blue-600/20 px-4 py-2 text-sm font-medium text-blue-400 hover:bg-blue-600/30 transition-colors"
                            >
                                <Plus className="h-4 w-4" />
                                Create your first goal
                            </button>
                        </div>
                    ) : (
                        goals.map((goal) => {
                            const prog = progress.find(p => p.goalId === goal.id)
                            const percentage = prog ? Math.min(100, (prog.actualValue / prog.targetValue) * 100) : 0

                            return (
                                <div key={goal.id} className="flex items-center justify-between px-6 py-4 hover:bg-gray-800/50 transition-colors">
                                    <div className="flex-1 space-y-1">
                                        <div className="flex items-center gap-2">
                                            <span className="font-medium text-gray-200">{goal.label || `${goal.goalType} on ${goal.domain || goal.category || 'all sites'}`}</span>
                                            <span className="text-xs rounded-full bg-gray-800 px-2 py-0.5 text-gray-400 uppercase">
                                                {goal.goalType.replace('_', ' ')}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-4 max-w-md">
                                            <div className="h-2 flex-1 rounded-full bg-gray-800">
                                                <div
                                                    className={`h-2 rounded-full transition-all ${goal.goalType.includes('limit')
                                                        ? (percentage > 90 ? 'bg-red-500' : 'bg-blue-500')
                                                        : (percentage >= 100 ? 'bg-green-500' : 'bg-blue-500')
                                                        }`}
                                                    style={{ width: `${percentage}%` }}
                                                />
                                            </div>
                                            <span className="text-sm text-gray-400 whitespace-nowrap">
                                                {formatSeconds(prog?.actualValue || 0)} / {formatSeconds(goal.targetSeconds || 0)}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="ml-4 flex items-center gap-1">
                                        <button
                                            onClick={() => openEdit(goal)}
                                            className="rounded-lg p-2 text-gray-500 hover:bg-gray-700 hover:text-gray-300 transition-colors"
                                            title="Edit goal"
                                        >
                                            <Pencil className="h-4 w-4" />
                                        </button>
                                        <button
                                            onClick={() => deleteGoal(goal.id)}
                                            className="rounded-lg p-2 text-gray-500 hover:bg-red-500/10 hover:text-red-500 transition-colors"
                                            title="Delete goal"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>
                                </div>
                            )
                        })
                    )}
                </div>
            </div>

            <GoalForm
                key={formOpen ? `edit-${editGoal?.id || 'new'}` : 'closed'}
                isOpen={formOpen}
                onClose={() => setFormOpen(false)}
                onSuccess={fetchData}
                editGoal={editGoal}
            />
        </div>
    )
}
