'use client'

interface SyncStatusBadgeProps {
  status: 'saved' | 'saving' | 'error'
  message?: string
}

export function SyncStatusBadge({ status, message }: SyncStatusBadgeProps) {
  const config = {
    saved: {
      icon: (
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
      ),
      className: 'text-green-400 bg-green-500/10',
      defaultMessage: 'Saved',
    },
    saving: {
      icon: (
        <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
      ),
      className: 'text-yellow-400 bg-yellow-500/10',
      defaultMessage: 'Saving...',
    },
    error: {
      icon: (
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      className: 'text-red-400 bg-red-500/10',
      defaultMessage: 'Error saving',
    },
  }

  const { icon, className, defaultMessage } = config[status]

  return (
    <div className="flex items-center gap-2">
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium ${className}`}>
        {icon}
        {message || defaultMessage}
      </span>
      {status === 'saved' && (
        <span className="text-xs text-gray-500">
          Changes will appear in your extension within 60 seconds.
        </span>
      )}
    </div>
  )
}
