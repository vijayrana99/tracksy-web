'use client'

import { Calendar, Download, ChevronDown } from 'lucide-react'

interface AnalyticsHeaderProps {
    range: string
    onRangeChange: (range: string) => void
    onExport: () => void
    isComparing: boolean
    onCompareToggle: () => void
}

export function AnalyticsHeader({
    range,
    onRangeChange,
    onExport,
    isComparing,
    onCompareToggle
}: AnalyticsHeaderProps) {
    return (
        <header className="sticky top-0 z-20 bg-gray-950/80 backdrop-blur-md border-b border-gray-800 px-8 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
                <h1 className="text-2xl font-bold text-gray-100">Analytics Hub</h1>
                <p className="text-sm text-gray-400">Deep-dive performance insights</p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2 bg-gray-900 border border-gray-800 rounded-lg px-3 py-2 cursor-pointer transition-colors hover:border-gray-700">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    <select
                        value={range}
                        onChange={(e) => onRangeChange(e.target.value)}
                        className="bg-transparent border-none focus:ring-0 text-sm py-0 cursor-pointer text-gray-200"
                    >
                        <option value="1d">Today</option>
                        <option value="7d">Last 7 Days</option>
                        <option value="15d">Last 15 Days</option>
                        <option value="30d">Last 30 Days</option>
                        <option value="custom">Custom Range</option>
                    </select>
                </div>

                <div
                    onClick={onCompareToggle}
                    className="flex items-center gap-3 px-3 py-2 bg-gray-900 border border-gray-800 rounded-lg cursor-pointer hover:border-gray-700 transition-colors"
                >
                    <span className="text-sm text-gray-400">Compare</span>
                    <div className={`relative inline-flex items-center h-5 w-10 cursor-pointer rounded-full transition-colors focus:outline-none ${isComparing ? 'bg-indigo-600' : 'bg-gray-700'}`}>
                        <span className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${isComparing ? 'translate-x-6' : 'translate-x-1'}`} />
                    </div>
                </div>

                <button
                    onClick={onExport}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors shadow-lg shadow-indigo-500/20"
                >
                    <Download className="w-4 h-4" />
                    Export
                </button>
            </div>
        </header>
    )
}
