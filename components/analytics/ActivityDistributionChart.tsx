'use client'

import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from 'recharts'
import { formatDuration } from '@/lib/utils/time'

interface ActivityDistributionChartProps {
    data: Array<{
        date: string
        totalSeconds: number
        productiveSeconds: number
        label?: string
    }>
    chartLabel?: string
}

export function ActivityDistributionChart({ data, chartLabel }: ActivityDistributionChartProps) {
    return (
        <div className="bg-gray-900 border border-gray-800 p-6 rounded-2xl w-full">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h3 className="font-bold text-lg text-gray-100">Activity Distribution</h3>
                    <p className="text-sm text-gray-500">Comparison of productive vs total session time</p>
                </div>
                <div className="flex items-center gap-4 text-xs">
                    {chartLabel && (
                        <span className="text-xs text-gray-500">{chartLabel}</span>
                    )}
                    <div className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-sm bg-indigo-500/40"></span>
                        <span className="text-gray-400">Total Time</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-sm bg-emerald-500/60"></span>
                        <span className="text-gray-400">Productive</span>
                    </div>
                </div>
            </div>

            <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                        <XAxis
                            dataKey="date"
                            tick={{ fontSize: 10, fill: '#6b7280' }}
                            axisLine={false}
                            tickLine={false}
                            tickFormatter={(val, index) => {
                                const item = data[index]
                                if (item?.label) return item.label
                                return new Date(val).toLocaleDateString(undefined, { weekday: 'short' }).toUpperCase()
                            }}
                        />
                        <YAxis
                            tick={{ fontSize: 10, fill: '#6b7280' }}
                            axisLine={false}
                            tickLine={false}
                            tickFormatter={(val) => `${Math.round(val / 3600)}h`}
                        />
                        <Tooltip
                            cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }}
                            contentStyle={{
                                backgroundColor: '#111827',
                                border: '1px solid #374151',
                                borderRadius: '8px',
                                fontSize: '12px',
                                color: '#f3f4f6'
                            }}
                            formatter={(value: number, name: string) => [
                                formatDuration(value),
                                name === 'totalSeconds' ? 'Total Time' : 'Productive Time'
                            ]}
                            labelFormatter={(label) => {
                                const item = data.find(d => d.date === label)
                                if (item?.label) return item.label
                                return new Date(String(label)).toLocaleDateString(undefined, { dateStyle: 'medium' })
                            }}
                        />
                        <Bar
                            dataKey="totalSeconds"
                            fill="#6366f1"
                            opacity={0.3}
                            radius={[2, 2, 0, 0]}
                            barSize={12}
                        />
                        <Bar
                            dataKey="productiveSeconds"
                            fill="#10b981"
                            opacity={0.6}
                            radius={[2, 2, 0, 0]}
                            barSize={12}
                            style={{ marginLeft: -12 }} // Overlay effect
                        />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    )
}
