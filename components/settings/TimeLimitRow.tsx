'use client'

import { useState } from 'react'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'

interface TimeRestriction {
  domain: string
  limitSeconds: number
}

interface TimeLimitRowProps {
  restriction: TimeRestriction
  onUpdate: (domain: string, limitSeconds: number) => void
  onRemove: (domain: string) => void
  loading?: boolean
}

export function TimeLimitRow({ restriction, onUpdate, onRemove, loading }: TimeLimitRowProps) {
  const hours = Math.floor(restriction.limitSeconds / 3600)
  const minutes = Math.floor((restriction.limitSeconds % 3600) / 60)

  const handleHoursChange = (newHours: number) => {
    onUpdate(restriction.domain, newHours * 3600 + minutes * 60)
  }

  const handleMinutesChange = (newMinutes: number) => {
    onUpdate(restriction.domain, hours * 3600 + newMinutes * 60)
  }

  return (
    <div className="flex items-center gap-4 p-3 bg-gray-900/50 border border-gray-800 rounded-lg">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-200 truncate">{restriction.domain}</p>
      </div>
      
      <div className="flex items-center gap-2">
        <Input
          type="number"
          min={0}
          max={23}
          value={hours}
          onChange={(e) => handleHoursChange(parseInt(e.target.value) || 0)}
          className="w-16 text-center"
          disabled={loading}
        />
        <span className="text-gray-500">h</span>
        <Input
          type="number"
          min={0}
          max={59}
          value={minutes}
          onChange={(e) => handleMinutesChange(parseInt(e.target.value) || 0)}
          className="w-16 text-center"
          disabled={loading}
        />
        <span className="text-gray-500">m</span>
      </div>

      <Button
        variant="ghost"
        size="sm"
        onClick={() => onRemove(restriction.domain)}
        disabled={loading}
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </Button>
    </div>
  )
}

interface TimeLimitListProps {
  restrictions: TimeRestriction[]
  onUpdate: (domain: string, limitSeconds: number) => void
  onRemove: (domain: string) => void
  onAdd: (domain: string, limitSeconds: number) => void
  loading?: boolean
}

export function TimeLimitList({ restrictions, onUpdate, onRemove, onAdd, loading }: TimeLimitListProps) {
  const [newDomain, setNewDomain] = useState('')
  const [newHours, setNewHours] = useState(1)
  const [newMinutes, setNewMinutes] = useState(0)

  const handleAdd = () => {
    if (newDomain && (newHours > 0 || newMinutes > 0)) {
      onAdd(newDomain, newHours * 3600 + newMinutes * 60)
      setNewDomain('')
      setNewHours(1)
      setNewMinutes(0)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-end gap-2 p-3 bg-gray-900/30 border border-gray-800 rounded-lg">
        <div className="flex-1">
          <Input
            value={newDomain}
            onChange={(e) => setNewDomain(e.target.value.toLowerCase())}
            placeholder="example.com"
            disabled={loading}
          />
        </div>
        <Input
          type="number"
          min={0}
          max={23}
          value={newHours}
          onChange={(e) => setNewHours(parseInt(e.target.value) || 0)}
          className="w-16 text-center"
          disabled={loading}
        />
        <span className="text-gray-500 text-sm">h</span>
        <Input
          type="number"
          min={0}
          max={59}
          value={newMinutes}
          onChange={(e) => setNewMinutes(parseInt(e.target.value) || 0)}
          className="w-16 text-center"
          disabled={loading}
        />
        <span className="text-gray-500 text-sm">m</span>
        <Button onClick={handleAdd} disabled={loading || !newDomain}>
          Add
        </Button>
      </div>

      {restrictions.length > 0 ? (
        <div className="space-y-2">
          {restrictions.map((restriction) => (
            <TimeLimitRow
              key={restriction.domain}
              restriction={restriction}
              onUpdate={onUpdate}
              onRemove={onRemove}
              loading={loading}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-gray-500">
          <svg className="h-12 w-12 mx-auto mb-3 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-sm">No time limits set</p>
          <p className="text-xs mt-1">Add daily limits for specific domains</p>
        </div>
      )}
    </div>
  )
}
