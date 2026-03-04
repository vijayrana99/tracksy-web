'use client'

import { useEffect, useState, useCallback, use } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { formatDuration } from '@/lib/utils/time'
import { getDateRange, getDefaultDateRange } from '@/lib/utils/date-range'

interface Site {
  domain: string
  faviconUrl: string | null
  totalSeconds: number
  totalVisits: number
  firstSeen: string
  lastSeen: string
}

interface SitesResponse {
  sites: Site[]
  total: number
  page: number
  pages: number
}

function Pagination({ page, pages, onPageChange }: {
  page: number
  pages: number
  onPageChange: (p: number) => void
}) {
  return (
    <div className="flex items-center justify-between border-t border-gray-800 px-4 py-3">
      <div className="text-sm text-gray-400">
        Page {page} of {pages}
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="rounded-lg px-3 py-1.5 text-sm text-gray-300 hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Previous
        </button>
        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pages}
          className="rounded-lg px-3 py-1.5 text-sm text-gray-300 hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Next
        </button>
      </div>
    </div>
  )
}

export default function SitesPage({ searchParams }: { searchParams: Promise<{ page?: string; q?: string; sort?: string; range?: string }> }) {
  const resolvedParams = use(searchParams)
  const searchParamsHook = useSearchParams()
  const router = useRouter()

  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<SitesResponse | null>(null)
  const [searchInput, setSearchInput] = useState(resolvedParams.q || '')

  const dateRange = searchParamsHook.get('range') || getDefaultDateRange()
  const page = parseInt(searchParamsHook.get('page') || '1', 10)
  const q = searchParamsHook.get('q') || ''
  const sort = searchParamsHook.get('sort') || 'time'

  const fetchSites = useCallback(async () => {
    setLoading(true)
    try {
      const { from, to } = getDateRange(dateRange)
      const queryParams = new URLSearchParams({ page: String(page), from, to })
      if (q) queryParams.set('q', q)
      if (sort) queryParams.set('sort', sort)

      const res = await fetch(`/api/stats/sites?${queryParams.toString()}`)
      const json = await res.json()
      setData(json)
    } catch (err) {
      console.error('Failed to fetch sites:', err)
    } finally {
      setLoading(false)
    }
  }, [dateRange, page, q, sort])

  useEffect(() => {
    fetchSites()
  }, [fetchSites])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const url = new URLSearchParams(searchParamsHook.toString())
    url.set('page', '1')
    if (searchInput) url.set('q', searchInput)
    else url.delete('q')
    router.push(`?${url.toString()}`)
  }

  const handleSort = (newSort: string) => {
    const url = new URLSearchParams(searchParamsHook.toString())
    url.set('sort', newSort)
    router.push(`?${url.toString()}`)
  }

  const handlePageChange = (newPage: number) => {
    const url = new URLSearchParams(searchParamsHook.toString())
    url.set('page', String(newPage))
    router.push(`?${url.toString()}`)
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={handleSearch} className="flex gap-2">
          <input
            type="text"
            placeholder="Search sites..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-64 rounded-lg border border-gray-700 bg-gray-900 px-3 py-2 text-sm text-gray-200 placeholder-gray-500 focus:border-blue-500 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-lg bg-gray-800 px-3 py-2 text-sm text-gray-200 hover:bg-gray-700"
          >
            Search
          </button>
        </form>

        <div className="flex gap-2">
          <select
            value={sort}
            onChange={(e) => handleSort(e.target.value)}
            className="rounded-lg border border-gray-700 bg-gray-900 px-3 py-2 text-sm text-gray-200 focus:border-blue-500 focus:outline-none"
          >
            <option value="time">Sort by Time</option>
            <option value="visits">Sort by Visits</option>
            <option value="name">Sort by Name</option>
          </select>
        </div>
      </div>

      <div className="rounded-xl border border-gray-800 bg-gray-900/50 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-gray-400">Loading...</div>
          </div>
        ) : !data || !data.sites || data.sites.length === 0 ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-gray-400">No sites found</div>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-800 text-left text-xs text-gray-500">
                    <th className="px-4 py-3 font-medium">Site</th>
                    <th className="px-4 py-3 font-medium">Total Time</th>
                    <th className="px-4 py-3 font-medium">Visits</th>
                    <th className="px-4 py-3 font-medium">Avg Session</th>
                    <th className="px-4 py-3 font-medium">First Seen</th>
                    <th className="px-4 py-3 font-medium">Last Seen</th>
                    <th className="px-4 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.sites.map((site) => {
                    const avgSession = site.totalVisits > 0 ? Math.round(site.totalSeconds / site.totalVisits) : 0
                    return (
                      <tr key={site.domain} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={site.faviconUrl || `https://www.google.com/s2/favicons?domain=${site.domain}&sz=32`}
                              alt=""
                              className="h-5 w-5 rounded"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect fill="%23434" width="16" height="16"/></svg>'
                              }}
                            />
                            <span className="text-sm font-medium text-gray-200">{site.domain}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-400">
                          {formatDuration(site.totalSeconds)}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-400">
                          {site.totalVisits}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-400">
                          {formatDuration(avgSession)}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-400">
                          {formatDate(site.firstSeen)}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-400">
                          {formatDate(site.lastSeen)}
                        </td>
                        <td className="px-4 py-3">
                          <button className="text-sm text-blue-400 hover:text-blue-300">
                            View
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            {data && data.pages > 1 && (
              <Pagination
                page={data.page}
                pages={data.pages}
                onPageChange={handlePageChange}
              />
            )}
          </>
        )}
      </div>
    </div>
  )
}
