'use client'

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'

interface WellbeingChartProps {
    data: any[]
}

export default function WellbeingChart({ data }: WellbeingChartProps) {
    if (!data || data.length === 0) {
        return (
            <div className="flex h-64 items-center justify-center rounded-xl border border-gray-800 bg-gray-900 text-gray-500 italic">
                No check-in data yet.
            </div>
        )
    }

    const formattedData = data.map(d => ({
        ...d,
        date: new Date(d.checkedInAt).toLocaleDateString([], { month: 'short', day: 'numeric' })
    })).reverse()

    return (
        <div className="h-80 w-full rounded-xl border border-gray-800 bg-gray-900 p-6">
            <h3 className="text-lg font-medium text-gray-100 mb-6">Wellbeing Trends</h3>
            <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={formattedData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                        <XAxis
                            dataKey="date"
                            stroke="#9CA3AF"
                            fontSize={12}
                            tickLine={false}
                            axisLine={false}
                        />
                        <YAxis
                            stroke="#9CA3AF"
                            fontSize={12}
                            tickLine={false}
                            axisLine={false}
                            domain={[1, 3]}
                            ticks={[1, 2, 3]}
                        />
                        <Tooltip
                            contentStyle={{ backgroundColor: '#111827', border: '1px solid #374151', borderRadius: '8px' }}
                            itemStyle={{ fontSize: '12px' }}
                        />
                        <Legend />
                        <Line
                            type="monotone"
                            dataKey="mood"
                            name="Mood"
                            stroke="#6366F1"
                            strokeWidth={2}
                            dot={{ r: 4, fill: '#6366F1' }}
                            activeDot={{ r: 6 }}
                        />
                        <Line
                            type="monotone"
                            dataKey="energy"
                            name="Energy"
                            stroke="#10B981"
                            strokeWidth={2}
                            dot={{ r: 4, fill: '#10B981' }}
                            activeDot={{ r: 6 }}
                        />
                        <Line
                            type="monotone"
                            dataKey="stress"
                            name="Stress"
                            stroke="#F59E0B"
                            strokeWidth={2}
                            dot={{ r: 4, fill: '#F59E0B' }}
                            activeDot={{ r: 6 }}
                        />
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </div>
    )
}
