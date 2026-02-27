'use client'

import { useState } from 'react'
import { DomainInput } from './DomainInput'
import { Button } from '@/components/ui/Button'

interface BlockedListProps {
  domains: string[]
  onAdd: (domain: string) => void
  onRemove: (domain: string) => void
  loading?: boolean
}

export function BlockedList({ domains, onAdd, onRemove, loading }: BlockedListProps) {
  const [newDomain, setNewDomain] = useState('')

  const handleAdd = () => {
    if (newDomain && !domains.includes(newDomain)) {
      onAdd(newDomain)
      setNewDomain('')
    }
  }

  return (
    <div className="space-y-4">
      <DomainInput
        value={newDomain}
        onChange={setNewDomain}
        onAdd={handleAdd}
        placeholder="example.com"
        disabled={loading}
      />

      {domains.length > 0 ? (
        <div className="space-y-2">
          {domains.map((domain) => (
            <div
              key={domain}
              className="flex items-center justify-between p-3 bg-gray-900/50 border border-gray-800 rounded-lg"
            >
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded bg-gray-800 flex items-center justify-center">
                  <svg className="h-4 w-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <span className="text-sm font-medium text-gray-200">{domain}</span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onRemove(domain)}
                disabled={loading}
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-gray-500">
          <svg className="h-12 w-12 mx-auto mb-3 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          <p className="text-sm">No blocked sites</p>
          <p className="text-xs mt-1">Add domains to block tracking</p>
        </div>
      )}
    </div>
  )
}
