'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? 'Tracksy'

interface NavItem {
  label: string
  href: string
  expandable?: boolean
  subItems?: { label: string; href: string }[]
}

interface SidebarProps {
  user?: {
    email: string
    name?: string
    avatarUrl?: string
  }
  onLogout?: () => void
}

const navItems: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard' },
  { label: 'Analytics', href: '/analytics' },
  { label: 'Sites', href: '/sites' },
  { label: 'Goals', href: '/goals' },
  { label: 'Focus', href: '/focus' },
  { label: 'AI Insights', href: '/ai' },
  {
    label: 'Settings',
    href: '/settings',
    expandable: true,
    subItems: [
      { label: 'Preferences', href: '/settings/preferences' },
      { label: 'Blocked Sites', href: '/settings/blocked' },
      { label: 'Time Limits', href: '/settings/limits' },
      { label: 'Notifications', href: '/settings/notifications' },
      { label: 'Pomodoro', href: '/settings/pomodoro' },
      { label: 'AI Settings', href: '/settings/ai' },
    ],
  },
  { label: 'Account', href: '/account' },
]

export function Sidebar({ user, onLogout }: SidebarProps) {
  const pathname = usePathname()
  const [settingsOpen, setSettingsOpen] = useState(false)

  const isSettingsPage = pathname.startsWith('/settings')

  return (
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
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors ${isSettingsPage
                    ? 'bg-gray-800 text-gray-100'
                    : 'text-gray-400 hover:bg-gray-800 hover:text-gray-100'
                    }`}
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
                {settingsOpen && item.subItems && (
                  <div className="ml-3 mt-1 space-y-1">
                    {item.subItems.map((subItem) => (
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
        <div className="flex items-center gap-3 px-2 py-2">
          {user?.avatarUrl ? (
            <img src={user.avatarUrl} alt="" className="h-9 w-9 rounded-full" />
          ) : (
            <div className="h-9 w-9 rounded-full bg-gray-700 flex items-center justify-center">
              <span className="text-sm font-medium text-gray-300">
                {user?.name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
              </span>
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-200 truncate">
              {user?.name || 'User'}
            </p>
            <p className="text-xs text-gray-500 truncate">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="mt-2 w-full rounded-lg px-3 py-2 text-sm text-gray-400 hover:bg-gray-800 hover:text-gray-100 transition-colors text-left"
        >
          Logout
        </button>
      </div>
    </aside>
  )
}
