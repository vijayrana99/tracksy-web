'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const settingsNavItems = [
  { label: 'Preferences', href: '/settings/preferences' },
  { label: 'Blocked Sites', href: '/settings/blocked' },
  { label: 'Time Limits', href: '/settings/limits' },
  { label: 'Notifications', href: '/settings/notifications' },
  { label: 'Pomodoro', href: '/settings/pomodoro' },
  { label: 'AI Settings', href: '/settings/ai' },
]

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()

  return (
    <div className="flex">
      <aside className="w-56 shrink-0 border-r border-gray-800">
        <nav className="sticky top-16 py-6 px-3 space-y-1">
          {settingsNavItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`block rounded-lg px-3 py-2 text-sm transition-colors ${pathname === item.href
                  ? 'bg-gray-800 text-gray-100'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-gray-100'
                }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>

      <div className="flex-1 min-w-0">
        {children}
      </div>
    </div>
  )
}
