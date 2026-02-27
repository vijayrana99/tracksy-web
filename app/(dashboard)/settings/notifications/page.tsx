'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { SyncStatusBadge } from '@/components/settings/SyncStatusBadge'

interface TimeNotification {
  domain: string
  thresholdSeconds: number
  customMessage?: string
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<TimeNotification[]>([])
  const [globalMessage, setGlobalMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved')

  useEffect(() => {
    async function fetchNotifications() {
      try {
        const res = await fetch('/api/settings')
        if (res.ok) {
          const data = await res.json()
          setNotifications(data.timeNotifications || [])
          setGlobalMessage(data.notificationMessage || '')
        }
      } catch (error) {
        console.error('Failed to fetch notifications:', error)
      } finally {
        setLoading(false)
      }
    }
    fetchNotifications()
  }, [])

  const handleSave = async () => {
    setSaving(true)
    setSaveStatus('saving')
    try {
      const res = await fetch('/api/settings/notifications', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          notifications,
          globalMessage: globalMessage || undefined,
        }),
      })
      if (res.ok) {
        setSaveStatus('saved')
      } else {
        setSaveStatus('error')
      }
    } catch (error) {
      console.error('Failed to save notifications:', error)
      setSaveStatus('error')
    } finally {
      setSaving(false)
    }
  }

  const handleAddNotification = () => {
    setNotifications([...notifications, { domain: '', thresholdSeconds: 3600 }])
  }

  const handleUpdateNotification = (index: number, updates: Partial<TimeNotification>) => {
    const newNotifications = [...notifications]
    newNotifications[index] = { ...newNotifications[index], ...updates }
    setNotifications(newNotifications)
  }

  const handleRemoveNotification = (index: number) => {
    setNotifications(notifications.filter((_, i) => i !== index))
  }

  const formatThreshold = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    if (hours > 0) return `${hours}h ${mins}m`
    return `${mins}m`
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
          <h2 className="text-lg font-semibold text-gray-100">Notifications</h2>
          <p className="text-sm text-gray-500">Configure when to receive alerts</p>
        </div>
        <SyncStatusBadge status={saveStatus} />
      </div>

      <Card>
        <CardHeader>
          <h3 className="text-sm font-medium text-gray-200">Global Notification Message</h3>
        </CardHeader>
        <CardContent>
          <Input
            value={globalMessage}
            onChange={(e) => setGlobalMessage(e.target.value)}
            placeholder="Enter a custom message to show with notifications"
            helperText="This message will appear with all time limit notifications"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <h3 className="text-sm font-medium text-gray-200">Per-Site Notifications</h3>
          <Button variant="ghost" size="sm" onClick={handleAddNotification}>
            + Add
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {notifications.length > 0 ? (
            notifications.map((notification, index) => (
              <div key={index} className="flex items-start gap-4 p-4 bg-gray-900/50 border border-gray-800 rounded-lg">
                <div className="flex-1">
                  <Input
                    value={notification.domain}
                    onChange={(e) => handleUpdateNotification(index, { domain: e.target.value })}
                    placeholder="example.com"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    min={60}
                    step={60}
                    value={notification.thresholdSeconds}
                    onChange={(e) => handleUpdateNotification(index, { thresholdSeconds: parseInt(e.target.value) || 3600 })}
                    className="w-24"
                  />
                  <span className="text-sm text-gray-500">seconds</span>
                </div>
                <div className="flex-1">
                  <Input
                    value={notification.customMessage || ''}
                    onChange={(e) => handleUpdateNotification(index, { customMessage: e.target.value })}
                    placeholder="Custom message (optional)"
                  />
                </div>
                <Button variant="ghost" size="sm" onClick={() => handleRemoveNotification(index)}>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </Button>
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-gray-500">
              <svg className="h-12 w-12 mx-auto mb-3 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              <p className="text-sm">No notifications configured</p>
              <p className="text-xs mt-1">Add domains to receive alerts when time limits are reached</p>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={handleSave} loading={saving}>
          Save Changes
        </Button>
      </div>
    </div>
  )
}
