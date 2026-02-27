'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'
import { TimeLimitList } from '@/components/settings/TimeLimitRow'
import { SyncStatusBadge } from '@/components/settings/SyncStatusBadge'
import { DomainInput } from '@/components/settings/DomainInput'

interface TimeRestriction {
  domain: string
  limitSeconds: number
}

export default function LimitsPage() {
  const [restrictions, setRestrictions] = useState<TimeRestriction[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved')

  useEffect(() => {
    async function fetchRestrictions() {
      try {
        const res = await fetch('/api/settings')
        if (res.ok) {
          const data = await res.json()
          setRestrictions(data.timeRestrictions || [])
        }
      } catch (error) {
        console.error('Failed to fetch restrictions:', error)
      } finally {
        setLoading(false)
      }
    }
    fetchRestrictions()
  }, [])

  const handleSave = async (newRestrictions: TimeRestriction[]) => {
    setSaving(true)
    setSaveStatus('saving')
    try {
      const res = await fetch('/api/settings/limits', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restrictions: newRestrictions }),
      })
      if (res.ok) {
        setRestrictions(newRestrictions)
        setSaveStatus('saved')
      } else {
        setSaveStatus('error')
      }
    } catch (error) {
      console.error('Failed to save restrictions:', error)
      setSaveStatus('error')
    } finally {
      setSaving(false)
    }
  }

  const handleAdd = (domain: string, limitSeconds: number) => {
    if (!restrictions.find(r => r.domain === domain)) {
      handleSave([...restrictions, { domain, limitSeconds }])
    }
  }

  const handleUpdate = (domain: string, limitSeconds: number) => {
    handleSave(restrictions.map(r => r.domain === domain ? { domain, limitSeconds } : r))
  }

  const handleRemove = (domain: string) => {
    handleSave(restrictions.filter(r => r.domain !== domain))
  }

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-2 border-blue-500 border-t-transparent rounded-full" />
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-100">Time Limits</h2>
          <p className="text-sm text-gray-500">Set daily time limits for specific domains</p>
        </div>
        <SyncStatusBadge status={saveStatus} />
      </div>

      <Card>
        <CardHeader>
          <h3 className="text-sm font-medium text-gray-200">Daily Limits</h3>
        </CardHeader>
        <CardContent>
          <TimeLimitList
            restrictions={restrictions}
            onAdd={handleAdd}
            onUpdate={handleUpdate}
            onRemove={handleRemove}
            loading={saving}
          />
        </CardContent>
      </Card>

      <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
        <div className="flex gap-3">
          <svg className="w-5 h-5 text-yellow-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <div>
            <p className="text-sm text-yellow-300">How time limits work</p>
            <p className="text-xs text-yellow-400/70 mt-1">
              When a site reaches its daily limit, the extension will block access. Users can temporarily defer blocks if allowed in preferences.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
