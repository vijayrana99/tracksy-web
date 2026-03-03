'use client'

import { formatDuration } from '@/lib/utils/time'

interface CategoryBreakdownProps {
    categories: Array<{
        name: string
        totalSeconds: number
        color: string
        percentage: number
    }>
    totalSites: number
}

export function CategoryBreakdown({ categories, totalSites }: CategoryBreakdownProps) {
    return (
        <section className="bg-gray-900 border border-gray-800 p-6 rounded-2xl w-full h-full">
            <h3 className="font-bold text-lg mb-6 text-gray-100">Category Breakdown</h3>
            <div className="flex flex-col sm:flex-row items-center gap-8">
                {/* Semi-Donut Chart (SVG) */}
                <div className="relative w-40 h-40 flex items-center justify-center shrink-0">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                        <circle
                            className="stroke-gray-800"
                            cx="18" cy="18" r="16"
                            fill="none"
                            strokeWidth="3"
                        />
                        {categories.map((cat, idx) => {
                            // Simple calculation for stacked circles
                            const prevPercentage = categories.slice(0, idx).reduce((acc, c) => acc + c.percentage, 0)
                            return (
                                <circle
                                    key={cat.name}
                                    cx="18" cy="18" r="16"
                                    fill="none"
                                    stroke={cat.color}
                                    strokeWidth="3"
                                    strokeDasharray={`${cat.percentage}, 100`}
                                    strokeDashoffset={-prevPercentage}
                                    className="transition-all duration-1000"
                                />
                            )
                        })}
                    </svg>
                    <div className="absolute flex flex-col items-center">
                        <span className="text-2xl font-bold text-gray-100">{totalSites}</span>
                        <span className="text-[10px] text-gray-500 uppercase tracking-wider">Sites</span>
                    </div>
                </div>

                {/* List Bars */}
                <div className="flex-1 w-full space-y-4">
                    {categories.map((cat) => (
                        <div key={cat.name} className="space-y-1">
                            <div className="flex justify-between text-xs mb-1">
                                <span className="text-gray-300 font-medium">{cat.name}</span>
                                <span className="text-gray-400 font-bold">{cat.percentage}%</span>
                            </div>
                            <div className="w-full bg-gray-800 h-1.5 rounded-full overflow-hidden">
                                <div
                                    className="h-full rounded-full transition-all duration-1000"
                                    style={{ width: `${cat.percentage}%`, backgroundColor: cat.color }}
                                />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    )
}
