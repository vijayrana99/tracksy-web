'use client'

import { useState, useRef, useEffect } from 'react'
import { LogOut } from 'lucide-react'

interface User {
  email: string
  fullName: string | null
  avatarUrl: string | null
}

interface UserMenuProps {
  user: User
  onLogout: () => void
}

export function UserMenu({ user, onLogout }: UserMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Derive up-to-2 initials from fullName, fall back to first char of email
  const displayName = user.fullName ?? user.email
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0].toUpperCase())
    .slice(0, 2)
    .join('')

  return (
    <div className="relative" ref={ref}>
      {/* Avatar button */}
      <button
        onClick={() => setIsOpen((v) => !v)}
        aria-label="User menu"
        aria-expanded={isOpen}
        className="h-9 w-9 rounded-full bg-gray-700 flex items-center justify-center hover:ring-2 hover:ring-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
      >
        {user.avatarUrl ? (
          <img src={user.avatarUrl} alt="" className="h-9 w-9 rounded-full object-cover" />
        ) : (
          <span className="text-sm font-medium text-gray-300">{initials}</span>
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-56 rounded-xl bg-gray-900 border border-gray-800/60 shadow-xl z-50">
          {/* User info */}
          <div className="px-4 py-3 border-b border-gray-800/60">
            <p className="text-sm font-medium text-gray-200 truncate">{displayName}</p>
            <p className="text-xs text-gray-500 truncate mt-0.5">{user.email}</p>
          </div>

          {/* Actions */}
          <div className="p-1.5">
            <button
              onClick={() => { setIsOpen(false); onLogout() }}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-400 hover:bg-gray-800 hover:text-gray-100 transition-colors text-left"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              Logout
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
