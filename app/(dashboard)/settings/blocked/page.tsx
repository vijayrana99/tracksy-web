'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'
import { BlockedList } from '@/components/settings/BlockedList'
import { SyncStatusBadge } from '@/components/settings/SyncStatusBadge'

export default function BlockedPage() {
  const [blockedDomains, setBlockedDomains] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved')

  useEffect(() => {
    async function fetchBlocked() {
      try {
        const res = await fetch('/api/settings')
        if (res.ok) {
          const data = await res.json()
          setBlockedDomains(data.blockedDomains || [])
        }
      } catch (error) {
        console.error('Failed to fetch blocked domains:', error)
      } finally {
        setLoading(false)
      }
    }
    fetchBlocked()
  }, [])

  const handleAdd = async (domain: string) => {
    setSaving(true)
    setSaveStatus('saving')
    const newDomains = [...blockedDomains, domain]
    
    try {
      const res = await fetch('/api/settings/blocked', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domains: newDomains }),
      })
      if (res.ok) {
        setBlockedDomains(newDomains)
        setSaveStatus('saved')
      } else {
        setSaveStatus('error')
      }
    } catch (error) {
      console.error('Failed to add blocked domain:', error)
      setSaveStatus('error')
    } finally {
      setSaving(false)
    }
  }

  const handleRemove = async (domain: string) => {
    setSaving(true)
    setSaveStatus('saving')
    const newDomains = blockedDomains.filter(d => d !== domain)
    
    try {
      const res = await fetch('/api/settings/blocked', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domains: newDomains }),
      })
      if (res.ok) {
        setBlockedDomains(newDomains)
        setSaveStatus('saved')
      } else {
        setSaveStatus('error')
      }
    } catch (error) {
      console.error('Failed to remove blocked domain:', error)
      setSaveStatus('error')
    } finally {
      setSaving(false)
    }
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
          <h2 className="text-lg font-semibold text-gray-100">Blocked Sites</h2>
          <p className="text-sm text-gray-500">Prevent tracking on specific domains</p>
        </div>
        <SyncStatusBadge status={saveStatus} />
      </div>

      <Card>
        <CardHeader>
          <h3 className="text-sm font-medium text-gray-200">Block List</h3>
        </CardHeader>
        <CardContent>
          <BlockedList
            domains={blockedDomains}
            onAdd={handleAdd}
            onRemove={handleRemove}
            loading={saving}
          />
        </CardContent>
      </Card>

      <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
        <div className="flex gap-3">
          <svg className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div>
            <p className="text-sm text-blue-300">How blocking works</p>
            <p className="text-xs text-blue-400/70 mt-1">
              Blocked sites will not be tracked by the extension. This applies to all devices connected to your account.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
