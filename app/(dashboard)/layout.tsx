'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { SuggestionNudge } from '@/components/ai/SuggestionNudge'
const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? 'Tracksy'

interface User {
  email: string
  fullName: string | null
  avatarUrl: string | null
}

const navItems = [
  { label: 'Dashboard', href: '/dashboard' },
  { label: 'Analytics', href: '/analytics' },
  { label: 'Sites', href: '/sites' },
  { label: 'Goals', href: '/goals' },
  { label: 'Focus', href: '/focus' },
  { label: 'AI Insights', href: '/ai' },
  { label: 'Settings', href: '/settings', expandable: true },
  { label: 'Account', href: '/account' },
]

const settingsSubItems = [
  { label: 'Preferences', href: '/settings/preferences' },
  { label: 'Blocked Sites', href: '/settings/blocked' },
  { label: 'Time Limits', href: '/settings/limits' },
  { label: 'Notifications', href: '/settings/notifications' },
  { label: 'Pomodoro', href: '/settings/pomodoro' },
  { label: 'AI Settings', href: '/settings/ai' },
]

const dateRangeOptions = [
  { label: 'Last 7d', value: '7d' },
  { label: 'Last 30d', value: '30d' },
  { label: 'Last 90d', value: '90d' },
  { label: 'Custom', value: 'custom' },
]

function getPageTitle(pathname: string): string {
  const segments = pathname.split('/').filter(Boolean)
  if (segments.length === 0) return 'Dashboard'

  const page = segments[0]
  return page.charAt(0).toUpperCase() + page.slice(1)
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [dateRange, setDateRange] = useState('30d')
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchUser() {
      try {
        const res = await fetch('/api/auth/me')
        if (res.ok) {
          const data = await res.json()
          setUser(data)
        } else {
          router.push('/login')
        }
      } catch {
        router.push('/login')
      } finally {
        setLoading(false)
      }
    }
    fetchUser()
  }, [router])

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
    } catch {
      // ignore errors
    }
    router.push('/login')
  }

  const pageTitle = getPageTitle(pathname)

  return (
    <div className="flex min-h-screen bg-gray-950">
      <aside className="fixed left-0 top-0 h-screen w-60 border-r border-gray-800 bg-gray-950 flex flex-col">
        <div className="flex h-16 items-center gap-2 border-b border-gray-800 px-4">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600" />
          <span className="text-lg font-semibold text-gray-100">{APP_NAME}</span>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => (
            <div key={item.href}>
              {item.expandable ? (
                <>
                  <button
                    onClick={() => setSettingsOpen(!settingsOpen)}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm text-gray-400 hover:bg-gray-800 hover:text-gray-100 transition-colors"
                  >
                    <span>{item.label}</span>
                    <svg
                      className={`h-4 w-4 transition-transform ${settingsOpen ? 'rotate-90' : ''}`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                  {settingsOpen && (
                    <div className="ml-3 mt-1 space-y-1">
                      {settingsSubItems.map((subItem) => (
                        <Link
                          key={subItem.href}
                          href={subItem.href}
                          className={`block rounded-lg px-3 py-1.5 text-sm transition-colors ${pathname === subItem.href
                            ? 'bg-gray-800 text-gray-100'
                            : 'text-gray-400 hover:bg-gray-800 hover:text-gray-100'
                            }`}
                        >
                          {subItem.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <Link
                  href={item.href}
                  className={`block rounded-lg px-3 py-2 text-sm transition-colors ${pathname === item.href || pathname.startsWith(item.href + '/')
                    ? 'bg-gray-800 text-gray-100'
                    : 'text-gray-400 hover:bg-gray-800 hover:text-gray-100'
                    }`}
                >
                  {item.label}
                </Link>
              )}
            </div>
          ))}
        </nav>

        <div className="border-t border-gray-800 p-3">
          {loading ? (
            <div className="flex items-center gap-3 px-2 py-2">
              <div className="h-9 w-9 rounded-full bg-gray-700 animate-pulse" />
              <div className="flex-1 min-w-0">
                <div className="h-4 w-24 bg-gray-700 rounded animate-pulse" />
                <div className="h-3 w-16 bg-gray-700 rounded mt-1 animate-pulse" />
              </div>
            </div>
          ) : user ? (
            <div className="flex items-center gap-3 px-2 py-2">
              <div className="h-9 w-9 rounded-full bg-gray-700 flex items-center justify-center">
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt="" className="h-9 w-9 rounded-full" />
                ) : (
                  <span className="text-sm font-medium text-gray-300">
                    {user.fullName?.charAt(0) || user.email.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-200 truncate">
                  {user.fullName || user.email}
                </p>
                <p className="text-xs text-gray-500 truncate">{user.email}</p>
              </div>
            </div>
          ) : null}
          <button
            onClick={handleLogout}
            className="mt-2 w-full rounded-lg px-3 py-2 text-sm text-gray-400 hover:bg-gray-800 hover:text-gray-100 transition-colors text-left"
          >
            Logout
          </button>
        </div>
      </aside>

      <div className="flex-1 pl-60">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-gray-800 bg-gray-950/80 px-6 backdrop-blur-sm">
          <h1 className="text-xl font-semibold text-gray-100">{pageTitle}</h1>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1 rounded-lg bg-gray-900 p-1">
              {dateRangeOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => setDateRange(option.value)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${dateRange === option.value
                    ? 'bg-gray-800 text-gray-100'
                    : 'text-gray-400 hover:text-gray-200'
                    }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs text-gray-500">
              <div className="h-2 w-2 rounded-full bg-green-500" />
              <span>Synced 2 min ago</span>
            </div>
          </div>
        </header>

        <main className="p-6">
          {children}
        </main>
      </div>
      <SuggestionNudge />
    </div>
  )
}
