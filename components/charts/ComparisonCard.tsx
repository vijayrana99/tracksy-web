'use client'

import { formatDuration } from '@/lib/utils/time'

interface ComparisonCardProps {
  currentSeconds: number
  previousSeconds: number
  currentLabel?: string
  previousLabel?: string
  topDomains?: Array<{
    domain: string
    seconds: number
  }>
}

export function ComparisonCard({
  currentSeconds,
  previousSeconds,
  currentLabel = 'This Period',
  previousLabel = 'Previous Period',
  topDomains = [],
}: ComparisonCardProps) {
  const delta = currentSeconds - previousSeconds
  const percentChange = previousSeconds > 0 
    ? ((currentSeconds - previousSeconds) / previousSeconds) * 100 
    : currentSeconds > 0 ? 100 : 0

  const isPositive = delta > 0
  const isNeutral = delta === 0

  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-4">
      <h3 className="text-sm font-medium text-gray-400 mb-4">Period Comparison</h3>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <p className="text-xs text-gray-500">{currentLabel}</p>
          <p className="text-xl font-semibold text-gray-100">{formatDuration(currentSeconds)}</p>
        </div>
        <div>
          <p className="text-xs text-gray-500">{previousLabel}</p>
          <p className="text-xl font-semibold text-gray-400">{formatDuration(previousSeconds)}</p>
        </div>
      </div>

      <div className={`flex items-center gap-2 p-3 rounded-lg ${
        isPositive 
          ? 'bg-red-500/10 text-red-400' 
          : isNeutral 
            ? 'bg-gray-800 text-gray-400'
            : 'bg-green-500/10 text-green-400'
      }`}>
        {isPositive ? (
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
          </svg>
        ) : isNeutral ? (
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14" />
          </svg>
        ) : (
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" />
          </svg>
        )}
        <span className="text-sm font-medium">
          {isPositive ? '+' : ''}{formatDuration(delta)} ({percentChange.toFixed(1)}%)
        </span>
      </div>

      {topDomains.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-800">
          <p className="text-xs text-gray-500 mb-2">Top Domains This Period</p>
          <div className="space-y-2">
            {topDomains.slice(0, 3).map((domain, index) => (
              <div key={domain.domain} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-600">{index + 1}.</span>
                  <span className="text-sm text-gray-300 truncate">{domain.domain}</span>
                </div>
                <span className="text-xs text-gray-400">{formatDuration(domain.seconds)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
