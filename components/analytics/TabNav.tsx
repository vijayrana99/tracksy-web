'use client'

import React from 'react'

interface TabNavProps {
    activeTab: string
    onTabChange: (tab: string) => void
}

export function TabNav({ activeTab, onTabChange }: TabNavProps) {
    const tabs = [
        { id: 'overview', label: 'Overview' },
        { id: 'sites', label: 'Sites' },
        { id: 'focus', label: 'Focus' },
        { id: 'goals', label: 'Goals' },
        { id: 'ai', label: 'AI', beta: true },
    ]

    return (
        <div className="px-8 mt-6">
            <nav className="flex gap-8 border-b border-gray-800">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => onTabChange(tab.id)}
                        className={`px-1 py-4 text-sm font-medium border-b-2 transition-all flex items-center gap-1.5 ${activeTab === tab.id
                                ? 'border-indigo-500 text-indigo-400'
                                : 'border-transparent text-gray-400 hover:text-gray-200'
                            }`}
                    >
                        {tab.label}
                        {tab.beta && (
                            <span className="bg-purple-500/10 text-purple-400 text-[10px] px-1.5 py-0.5 rounded uppercase font-bold tracking-wider">
                                Beta
                            </span>
                        )}
                    </button>
                ))}
            </nav>
        </div>
    )
}
