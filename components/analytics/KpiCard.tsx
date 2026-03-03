'use client'

import { TrendingUp, TrendingDown } from 'lucide-react'

interface KpiCardProps {
    label: string
    value: string
    subValue?: string
    trend?: {
        value: number
        positive: boolean
    }
    percentage?: string
}

export function KpiCard({ label, value, subValue, trend, percentage }: KpiCardProps) {
    return (
        <div className="bg-gray-900 border border-gray-800 p-5 rounded-2xl transition-all hover:border-gray-700">
            <div className="flex justify-between items-start mb-2">
                <span className="text-gray-400 text-xs uppercase font-semibold tracking-wider font-mono">{label}</span>
                {trend && (
                    <span className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold ${trend.positive ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'}`}>
                        {trend.positive ? '+' : ''}{trend.value}%
                        {trend.positive ? <TrendingUp className="w-2.5 h-2.5" /> : <TrendingDown className="w-2.5 h-2.5" />}
                    </span>
                )}
                {!trend && percentage && (
                    <span className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-gray-800 text-gray-400">
                        {percentage}
                    </span>
                )}
            </div>
            <p className="text-3xl font-bold text-gray-100">{value}</p>
            {subValue && <p className="text-xs text-gray-500 mt-2">{subValue}</p>}
        </div>
    )
}
