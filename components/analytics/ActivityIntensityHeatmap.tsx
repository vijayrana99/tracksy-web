'use client'

import { useMemo } from 'react'
import { formatDuration } from '@/lib/utils/time'

interface ActivityIntensityHeatmapProps {
    data: Array<{
        date: string
        hour: number
        totalSeconds: number
    }>
}

export function ActivityIntensityHeatmap({ data }: ActivityIntensityHeatmapProps) {
    const hours = Array.from({ length: 24 }, (_, i) => i)

    // Group data by date for rows
    const rows = useMemo(() => {
        const grouped: Record<string, Record<number, number>> = {}
        data.forEach(item => {
            if (!grouped[item.date]) grouped[item.date] = {}
            grouped[item.date][item.hour] = item.totalSeconds
        })
        return Object.entries(grouped).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 7) // Last 7 days
    }, [data])

    const maxVal = useMemo(() => {
        return Math.max(...data.map(d => d.totalSeconds), 1)
    }, [data])

    const getIntensityClass = (value: number) => {
        const ratio = value / maxVal
        if (ratio === 0) return 'bg-gray-800'
        if (ratio < 0.2) return 'bg-blue-900/50'
        if (ratio < 0.4) return 'bg-blue-800'
        if (ratio < 0.6) return 'bg-blue-700'
        if (ratio < 0.8) return 'bg-blue-600'
        return 'bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]'
    }

    return (
        <section className="bg-gray-900 border border-gray-800 p-6 rounded-2xl w-full h-full">
            <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-lg text-gray-100">Activity Intensity</h3>
                <div className="flex items-center gap-1 text-[10px] text-gray-500">
                    <span>Less</span>
                    <div className="flex gap-1 mx-1">
                        <div className="w-2.5 h-2.5 bg-gray-800 rounded-sm"></div>
                        <div className="w-2.5 h-2.5 bg-blue-900/50 rounded-sm"></div>
                        <div className="w-2.5 h-2.5 bg-blue-700 rounded-sm"></div>
                        <div className="w-2.5 h-2.5 bg-blue-500 rounded-sm"></div>
                    </div>
                    <span>More</span>
                </div>
            </div>

            <div className="space-y-1">
                {rows.map(([date, hourData]) => (
                    <div key={date} className="flex items-center gap-2">
                        <span className="w-8 text-[10px] text-gray-600 font-mono shrink-0">
                            {new Date(date).toLocaleDateString(undefined, { weekday: 'short' }).toUpperCase()}
                        </span>
                        <div className="grid grid-cols-24 gap-1 flex-1">
                            {hours.map(hour => (
                                <div
                                    key={hour}
                                    className={`aspect-square min-w-[8px] rounded-[2px] transition-all cursor-pointer hover:ring-1 hover:ring-white/50 ${getIntensityClass(hourData[hour] || 0)}`}
                                    title={`${date} ${hour}:00 - ${formatDuration(hourData[hour] || 0)}`}
                                />
                            ))}
                        </div>
                    </div>
                ))}
            </div>

            <div className="mt-4 flex justify-between text-[10px] text-gray-500 px-1 font-mono">
                <span className="ml-10">00:00</span>
                <span>06:00</span>
                <span>12:00</span>
                <span>18:00</span>
                <span>23:59</span>
            </div>
        </section>
    )
}
