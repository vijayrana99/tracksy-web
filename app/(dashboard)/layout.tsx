'use client'

import { useState, useEffect, useCallback, Suspense } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { SuggestionNudge } from '@/components/ai/SuggestionNudge'
import { useAuth } from '@/components/providers/AuthProvider'
import { DateRangePicker } from '@/components/layout/DateRangePicker'
import {
  LayoutDashboard,
  BarChart2,
  Globe,
  Target,
  Timer,
  Sparkles,
  Settings,
  User as UserIcon,
  ChevronRight,
  LogOut,
} from 'lucide-react'
import { 
  saveDateRangeToStorage, 
  loadDateRangeFromStorage, 
  getDefaultDateRange,
  buildDateRangeUrl 
} from '@/lib/utils/date-range'

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? 'Tracksy'

const navItems = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Analytics', href: '/analytics', icon: BarChart2 },
  { label: 'Sites', href: '/sites', icon: Globe },
  { label: 'Goals', href: '/goals', icon: Target },
  { label: 'Focus', href: '/focus', icon: Timer },
  { label: 'AI Insights', href: '/ai', icon: Sparkles },
  { label: 'Settings', href: '/settings', expandable: true, icon: Settings },
  { label: 'Account', href: '/account', icon: UserIcon },
]

const settingsSubItems = [
  { label: 'Preferences', href: '/settings/preferences' },
  { label: 'Blocked Sites', href: '/settings/blocked' },
  { label: 'Time Limits', href: '/settings/limits' },
  { label: 'Notifications', href: '/settings/notifications' },
  { label: 'Pomodoro', href: '/settings/pomodoro' },
  { label: 'AI Settings', href: '/settings/ai' },
]

function getPageTitle(pathname: string): string {
  const segments = pathname.split('/').filter(Boolean)
  if (segments.length === 0) return 'Dashboard'
  const page = segments[0]
  return page.charAt(0).toUpperCase() + page.slice(1)
}

function DashboardLayoutContent({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, loading, logout } = useAuth()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [dateRange, setDateRange] = useState(getDefaultDateRange())
  const [isInitialized, setIsInitialized] = useState(false)

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    }
  }, [user, loading, router])

  useEffect(() => {
    if (isInitialized) return
    
    const urlRange = searchParams.get('range')
    if (urlRange) {
      setDateRange(urlRange)
      saveDateRangeToStorage(urlRange)
    } else {
      const stored = loadDateRangeFromStorage()
      if (stored) {
        setDateRange(stored)
      }
    }
    setIsInitialized(true)
  }, [searchParams, isInitialized])

  const handleDateRangeChange = useCallback((newRange: string) => {
    setDateRange(newRange)
    saveDateRangeToStorage(newRange)
    
    const url = buildDateRangeUrl(newRange)
    router.push(url, { scroll: false })
  }, [router])

  const handleLogout = async () => {
    await logout()
  }

  const pageTitle = getPageTitle(pathname)

  return (
    <div className="flex min-h-screen bg-gray-950">
      <aside className="fixed left-0 top-0 h-screen w-60 border-r border-gray-800 bg-gray-950 flex flex-col">
        <div className="flex h-16 items-center gap-2 border-b border-gray-800 px-4">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600" />
          <span className="text-lg font-semibold text-gray-100">{APP_NAME}</span>
        </div>

        <nav className="flex-1 space-y-1 p-3 overflow-y-auto">
          {navItems.map((item) => (
            <div key={item.href}>
              {item.expandable ? (
                <>
                  <button
                    onClick={() => setSettingsOpen(!settingsOpen)}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors ${pathname.startsWith(item.href)
                      ? 'bg-gray-800 text-gray-100'
                      : 'text-gray-400 hover:bg-gray-800 hover:text-gray-100'
                      }`}
                  >
                    <span className="flex items-center gap-3">
                      {item.icon && <item.icon className="h-4 w-4 shrink-0" />}
                      {item.label}
                    </span>
                    <ChevronRight
                      className={`h-4 w-4 transition-transform ${settingsOpen ? 'rotate-90' : ''}`}
                    />
                  </button>
                  {settingsOpen && (
                    <div className="ml-7 mt-1 space-y-1">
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
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${pathname === item.href || pathname.startsWith(item.href + '/')
                    ? 'bg-gray-800 text-gray-100'
                    : 'text-gray-400 hover:bg-gray-800 hover:text-gray-100'
                    }`}
                >
                  {item.icon && <item.icon className="h-4 w-4 shrink-0" />}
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
            className="mt-2 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-400 hover:bg-gray-800 hover:text-gray-100 transition-colors text-left"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            Logout
          </button>
        </div>
      </aside>

      <div className="flex-1 pl-60">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-gray-800 bg-gray-950/80 px-6 backdrop-blur-sm">
          <div className="flex flex-col">
            <h1 className="text-xl font-semibold text-gray-100">{pageTitle}</h1>
            <div className="flex items-center gap-1.5 text-[10px] text-gray-500">
              <div className="h-1.5 w-1.5 rounded-full bg-green-500" />
              <span>Synced 2 min ago</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <DateRangePicker value={dateRange} onChange={handleDateRangeChange} />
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

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen bg-gray-950 items-center justify-center">
        <div className="animate-spin h-8 w-8 border-2 border-blue-500 border-t-transparent rounded-full" />
      </div>
    }>
      <DashboardLayoutContent>{children}</DashboardLayoutContent>
    </Suspense>
  )
}
