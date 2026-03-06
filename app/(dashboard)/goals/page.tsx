'use client'

import { useState, useEffect, useCallback } from 'react'
import { Plus, Target, Award, Zap, TrendingUp, Edit2, Trash2 } from 'lucide-react'
import { GoalForm } from '@/components/goals/GoalForm'
import { getDateRange, getDefaultDateRange } from '@/lib/utils/date-range'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function fmt(min: number) {
    if (!min) return '0m'
    const h = Math.floor(min / 60), m = min % 60
    return h && m ? `${h}h ${m}m` : h ? `${h}h` : `${m}m`
}

function goalStatus(goal: any, prog: any) {
    if (!prog) return { label: 'On track', barColor: '#34d399', textCls: 'text-emerald-400', bgCls: 'bg-emerald-500/15' }

    const pct = prog.targetValue > 0 ? (prog.actualValue / prog.targetValue) * 100 : 0
    const isLimit = goal.goalType.includes('limit')

    if (isLimit) {
        if (pct >= 100) return { label: 'Exceeded', barColor: '#ef4444', textCls: 'text-red-400', bgCls: 'bg-red-500/15' }
        if (pct >= 80) return { label: 'Near limit', barColor: '#f59e0b', textCls: 'text-amber-400', bgCls: 'bg-amber-500/15' }
        return { label: 'On track', barColor: '#34d399', textCls: 'text-emerald-400', bgCls: 'bg-emerald-500/15' }
    } else {
        if (pct >= 100) return { label: 'Met', barColor: '#6366f1', textCls: 'text-indigo-400', bgCls: 'bg-indigo-500/15' }
        if (pct >= 50) return { label: 'In progress', barColor: '#f59e0b', textCls: 'text-amber-400', bgCls: 'bg-amber-500/15' }
        return { label: 'Behind', barColor: '#ef4444', textCls: 'text-red-400', bgCls: 'bg-red-500/15' }
    }
}

// ─── Goal Row ─────────────────────────────────────────────────────────────────

function GoalRow({ goal, prog, onEdit, onDelete }: { goal: any, prog: any, onEdit: (g: any) => void, onDelete: (id: string) => void }) {
    const status = goalStatus(goal, prog)
    const actual = prog?.actualValue || 0
    const target = prog?.targetValue || goal.targetSeconds || 0
    const pct = Math.min(target > 0 ? (actual / target) * 100 : 0, 100)

    return (
        <div className="grid items-center px-5 py-4 border-b border-gray-800/40 last:border-0 hover:bg-gray-800/20 transition-colors group"
            style={{ gridTemplateColumns: 'auto minmax(0, 40fr) minmax(0, 45fr) auto', gap: '0 24px' }}>

            {/* Left accent bar */}
            <div className="w-1 h-10 rounded-full flex-shrink-0" style={{ background: status.barColor }} />

            {/* Name + badges + target — constrained */}
            <div className="min-w-0">
                <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                    <p className="text-sm font-black text-white truncate">{goal.label || goal.domain || goal.category || 'Untitled'}</p>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-800 text-gray-400 whitespace-nowrap flex-shrink-0 uppercase">
                        {goal.goalType.replace('_', ' ')}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap flex-shrink-0 uppercase ${status.bgCls} ${status.textCls}`}>
                        {status.label}
                    </span>
                </div>
                <span className="text-[11px] text-gray-500 truncate block">
                    {goal.scope === 'category' ? '📁' : goal.scope === 'domain' ? '🌐' : '⚡'} {goal.category || goal.domain || 'Total Time'}
                </span>
            </div>

            {/* Progress bar — ~45% of the row */}
            <div className="flex flex-col gap-1.5 min-w-0">
                <div className="flex justify-between items-center">
                    <span className="text-[11px] text-gray-500 tabular-nums">{fmt(actual / 60)}</span>
                    <span className="text-[11px] text-gray-600 tabular-nums">{fmt(target / 60)}</span>
                </div>
                <div className="w-full bg-gray-800 rounded-full h-1.5 overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${pct}%`, background: status.barColor }} />
                </div>
                <p className="text-[10px] text-gray-600 text-right tabular-nums">{Math.round(pct)}%</p>
            </div>

            {/* Actions — fade in on hover */}
            <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity pl-4 border-l border-gray-800/40">
                <button onClick={() => onEdit(goal)}
                    className="size-8 rounded-lg bg-gray-800 hover:bg-gray-700 flex items-center justify-center text-gray-400 hover:text-white transition-colors">
                    <Edit2 className="h-3.5 w-3.5" />
                </button>
                <button onClick={() => onDelete(goal.id)}
                    className="size-8 rounded-lg bg-gray-800 hover:bg-red-500/15 flex items-center justify-center text-gray-500 hover:text-red-400 transition-colors">
                    <Trash2 className="h-3.5 w-3.5" />
                </button>
            </div>
        </div>
    )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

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
                setGoals(goalsData.goals || [])
                setProgress(progressData.progress || [])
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

    if (loading) {
        return <div className="p-8 text-gray-400">Loading goals...</div>
    }

    const metCount = progress.filter(p => p.isMet).length
    const onTrack = progress.filter(p => {
        const goal = goals.find(g => g.id === p.goalId)
        return ['On track', 'Met', 'In progress'].includes(goalStatus(goal, p).label)
    }).length
    const successRate = progress.length ? Math.round((onTrack / progress.length) * 100) : 0

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-black text-white">Your Goals</h2>
                    <p className="text-sm text-gray-500">Track and manage your productivity targets.</p>
                </div>
                <button onClick={openCreate}
                    className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-black px-4 py-2.5 rounded-xl transition-all shadow-lg shadow-indigo-500/20">
                    <Plus className="h-4 w-4" /> Create Goal
                </button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {[
                    { label: 'Success Rate', value: `${successRate}%`, Icon: TrendingUp, color: 'text-indigo-400', ring: 'bg-indigo-500/10' },
                    { label: 'Goals Met', value: metCount, Icon: Award, color: 'text-violet-400', ring: 'bg-violet-500/10' },
                    { label: 'Active Goals', value: goals.length, Icon: Zap, color: 'text-emerald-400', ring: 'bg-emerald-500/10' },
                ].map(({ label, value, Icon, color, ring }) => (
                    <div key={label} className={`${ring} border border-gray-800/60 rounded-2xl px-5 py-4 flex items-center gap-4`}>
                        <div className="size-10 rounded-xl bg-gray-800/70 flex items-center justify-center flex-shrink-0">
                            <Icon className={`h-5 w-5 ${color}`} />
                        </div>
                        <div>
                            <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">{label}</p>
                            <p className={`text-2xl font-black ${color}`}>{value}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Goal List */}
            <div className="bg-gray-900/50 border border-gray-800/60 rounded-2xl overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-800/50 flex items-center gap-2">
                    <Target className="h-4 w-4 text-indigo-400" />
                    <p className="text-sm font-black text-white">Active Goals</p>
                    {goals.length > 0 && <span className="text-[10px] text-gray-600 bg-gray-800 px-2 py-0.5 rounded-full">{goals.length}</span>}
                </div>

                {goals.length === 0 ? (
                    <div className="py-14 flex flex-col items-center gap-3 text-center">
                        <Target className="h-8 w-8 text-gray-700" />
                        <p className="text-gray-500 font-bold">No goals yet</p>
                        <p className="text-gray-600 text-xs">Create your first goal to start tracking.</p>
                        <button onClick={openCreate}
                            className="mt-1 flex items-center gap-2 bg-indigo-600/80 hover:bg-indigo-600 text-white text-sm font-black px-4 py-2 rounded-xl transition-all">
                            <Plus className="h-3.5 w-3.5" /> Create Goal
                        </button>
                    </div>
                ) : (
                    goals.map(goal => (
                        <GoalRow
                            key={goal.id}
                            goal={goal}
                            prog={progress.find(p => p.goalId === goal.id)}
                            onEdit={openEdit}
                            onDelete={deleteGoal}
                        />
                    ))
                )}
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
