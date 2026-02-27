'use client'

import { formatDuration } from '@/lib/utils/time'

interface Site {
  domain: string
  totalSeconds: number
  totalVisits: number
  faviconUrl?: string
}

interface TopSitesListProps {
  sites: Site[]
  limit?: number
}

export function TopSitesList({ sites, limit = 5 }: TopSitesListProps) {
  const displaySites = sites.slice(0, limit)
  const maxTime = Math.max(...sites.map(s => s.totalSeconds), 1)

  const defaultFavicon = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect fill="%23434" width="16" height="16"/></svg>'

  return (
    <div className="space-y-3">
      {displaySites.map((site) => (
        <div key={site.domain} className="flex items-center gap-3">
          <img
            src={site.faviconUrl || `https://www.google.com/s2/favicons?domain=${site.domain}&sz=32`}
            alt=""
            className="h-5 w-5 rounded"
            onError={(e) => { 
              (e.target as HTMLImageElement).src = defaultFavicon 
            }}
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <p className="truncate text-sm font-medium text-gray-200">{site.domain}</p>
              <p className="text-xs text-gray-400">{formatDuration(site.totalSeconds)}</p>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-gray-800">
              <div
                className="h-full rounded-full bg-blue-500"
                style={{ width: `${(site.totalSeconds / maxTime) * 100}%` }}
              />
            </div>
          </div>
          <span className="text-xs text-gray-500">{site.totalVisits} visits</span>
        </div>
      ))}
      {sites.length === 0 && (
        <p className="text-sm text-gray-500 text-center py-4">No sites tracked yet</p>
      )}
    </div>
  )
}
