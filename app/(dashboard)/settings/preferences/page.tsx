'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { SyncStatusBadge } from '@/components/settings/SyncStatusBadge'

interface UserPreferences {
  nightMode: boolean
  viewTimeInBadge: boolean
  inactivityIntervalS: number
  dailyNotificationEnabled: boolean
  dailyNotificationTimeMs: number
  allowBlockDeferral: boolean
  showChangelog: boolean
  timezone: string
}

const initialPreferences: UserPreferences = {
  nightMode: false,
  viewTimeInBadge: true,
  inactivityIntervalS: 30,
  dailyNotificationEnabled: true,
  dailyNotificationTimeMs: 72000000,
  allowBlockDeferral: true,
  showChangelog: false,
  timezone: 'UTC',
}

export default function PreferencesPage() {
  const [preferences, setPreferences] = useState<UserPreferences>(initialPreferences)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved')

  useEffect(() => {
    async function fetchPreferences() {
      try {
        const res = await fetch('/api/settings')
        if (res.ok) {
          const data = await res.json()
          setPreferences({
            nightMode: data.preferences?.nightMode ?? initialPreferences.nightMode,
            viewTimeInBadge: data.preferences?.viewTimeInBadge ?? initialPreferences.viewTimeInBadge,
            inactivityIntervalS: data.preferences?.inactivityIntervalS ?? initialPreferences.inactivityIntervalS,
            dailyNotificationEnabled: data.preferences?.dailyNotificationEnabled ?? initialPreferences.dailyNotificationEnabled,
            dailyNotificationTimeMs: data.preferences?.dailyNotificationTimeMs ?? initialPreferences.dailyNotificationTimeMs,
            allowBlockDeferral: data.preferences?.allowBlockDeferral ?? initialPreferences.allowBlockDeferral,
            showChangelog: data.preferences?.showChangelog ?? initialPreferences.showChangelog,
            timezone: data.preferences?.timezone ?? initialPreferences.timezone,
          })
        }
      } catch (error) {
        console.error('Failed to fetch preferences:', error)
      } finally {
        setLoading(false)
      }
    }
    fetchPreferences()
  }, [])

  const handleSave = async () => {
    setSaving(true)
    setSaveStatus('saving')
    try {
      const res = await fetch('/api/settings/preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(preferences),
      })
      if (res.ok) {
        setSaveStatus('saved')
      } else {
        setSaveStatus('error')
      }
    } catch (error) {
      console.error('Failed to save preferences:', error)
      setSaveStatus('error')
    } finally {
      setSaving(false)
    }
  }

  const handleChange = <K extends keyof UserPreferences>(key: K, value: UserPreferences[K]) => {
    setPreferences(prev => ({ ...prev, [key]: value }))
    setSaveStatus('saved')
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
          <h2 className="text-lg font-semibold text-gray-100">Preferences</h2>
          <p className="text-sm text-gray-500">Customize your Tracksy experience</p>
        </div>
        <SyncStatusBadge status={saveStatus} />
      </div>

      <Card>
        <CardHeader>
          <h3 className="text-sm font-medium text-gray-200">Display</h3>
        </CardHeader>
        <CardContent className="space-y-4">
          <label className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-300">Night Mode</p>
              <p className="text-xs text-gray-500">Use dark theme</p>
            </div>
            <button
              onClick={() => handleChange('nightMode', !preferences.nightMode)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                preferences.nightMode ? 'bg-blue-600' : 'bg-gray-700'
              }`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                preferences.nightMode ? 'translate-x-6' : 'translate-x-1'
              }`} />
            </button>
          </label>

          <label className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-300">Show Time in Badge</p>
              <p className="text-xs text-gray-500">Display time tracked in extension icon</p>
            </div>
            <button
              onClick={() => handleChange('viewTimeInBadge', !preferences.viewTimeInBadge)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                preferences.viewTimeInBadge ? 'bg-blue-600' : 'bg-gray-700'
              }`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                preferences.viewTimeInBadge ? 'translate-x-6' : 'translate-x-1'
              }`} />
            </button>
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h3 className="text-sm font-medium text-gray-200">Notifications</h3>
        </CardHeader>
        <CardContent className="space-y-4">
          <label className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-300">Daily Summary</p>
              <p className="text-xs text-gray-500">Receive daily activity summary</p>
            </div>
            <button
              onClick={() => handleChange('dailyNotificationEnabled', !preferences.dailyNotificationEnabled)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                preferences.dailyNotificationEnabled ? 'bg-blue-600' : 'bg-gray-700'
              }`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                preferences.dailyNotificationEnabled ? 'translate-x-6' : 'translate-x-1'
              }`} />
            </button>
          </label>

          {preferences.dailyNotificationEnabled && (
            <div>
              <label className="block text-sm text-gray-300 mb-2">Notification Time</label>
              <Input
                type="time"
                value={new Date(preferences.dailyNotificationTimeMs).toTimeString().slice(0, 5)}
                onChange={(e) => {
                  const [hours, minutes] = e.target.value.split(':').map(Number)
                  handleChange('dailyNotificationTimeMs', hours * 3600000 + minutes * 60000)
                }}
                className="w-32"
              />
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h3 className="text-sm font-medium text-gray-200">Behavior</h3>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm text-gray-300 mb-2">Inactivity Interval</label>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min={1}
                max={120}
                value={preferences.inactivityIntervalS}
                onChange={(e) => handleChange('inactivityIntervalS', parseInt(e.target.value) || 30)}
                className="w-24"
              />
              <span className="text-sm text-gray-500">minutes</span>
            </div>
            <p className="text-xs text-gray-500 mt-1">Consider you inactive after this duration</p>
          </div>

          <label className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-300">Allow Block Deferral</p>
              <p className="text-xs text-gray-500">Allow temporarily deferring site blocks</p>
            </div>
            <button
              onClick={() => handleChange('allowBlockDeferral', !preferences.allowBlockDeferral)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                preferences.allowBlockDeferral ? 'bg-blue-600' : 'bg-gray-700'
              }`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                preferences.allowBlockDeferral ? 'translate-x-6' : 'translate-x-1'
              }`} />
            </button>
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h3 className="text-sm font-medium text-gray-200">Account</h3>
        </CardHeader>
        <CardContent>
          <div>
            <label className="block text-sm text-gray-300 mb-2">Timezone</label>
            <select
              value={preferences.timezone}
              onChange={(e) => handleChange('timezone', e.target.value)}
              className="w-full max-w-xs px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-gray-100"
            >
              <option value="UTC">UTC</option>
              <option value="America/New_York">Eastern Time</option>
              <option value="America/Chicago">Central Time</option>
              <option value="America/Denver">Mountain Time</option>
              <option value="America/Los_Angeles">Pacific Time</option>
              <option value="Europe/London">London</option>
              <option value="Europe/Paris">Paris</option>
              <option value="Asia/Tokyo">Tokyo</option>
              <option value="Asia/Kolkata">India</option>
            </select>
          </div>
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
