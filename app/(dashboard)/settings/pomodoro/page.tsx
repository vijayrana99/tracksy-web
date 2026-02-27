'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { SyncStatusBadge } from '@/components/settings/SyncStatusBadge'

interface PomodoroSettings {
  isEnabled: boolean
  workSeconds: number
  restSeconds: number
  frequency: number
  soundAfterWork: string
  soundAfterRest: string
  soundAfterFinish: string
}

const defaultSettings: PomodoroSettings = {
  isEnabled: false,
  workSeconds: 1500,
  restSeconds: 300,
  frequency: 3,
  soundAfterWork: 'Sound 3',
  soundAfterRest: 'Sound 8',
  soundAfterFinish: 'Sound 10',
}

const soundOptions = [
  'Sound 1', 'Sound 2', 'Sound 3', 'Sound 4', 'Sound 5',
  'Sound 6', 'Sound 7', 'Sound 8', 'Sound 9', 'Sound 10'
]

export default function PomodoroPage() {
  const [settings, setSettings] = useState<PomodoroSettings>(defaultSettings)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved')

  useEffect(() => {
    async function fetchSettings() {
      try {
        const res = await fetch('/api/settings')
        if (res.ok) {
          const data = await res.json()
          setSettings({
            isEnabled: data.pomodoro?.isEnabled ?? defaultSettings.isEnabled,
            workSeconds: data.pomodoro?.workSeconds ?? defaultSettings.workSeconds,
            restSeconds: data.pomodoro?.restSeconds ?? defaultSettings.restSeconds,
            frequency: data.pomodoro?.frequency ?? defaultSettings.frequency,
            soundAfterWork: data.pomodoro?.soundAfterWork ?? defaultSettings.soundAfterWork,
            soundAfterRest: data.pomodoro?.soundAfterRest ?? defaultSettings.soundAfterRest,
            soundAfterFinish: data.pomodoro?.soundAfterFinish ?? defaultSettings.soundAfterFinish,
          })
        }
      } catch (error) {
        console.error('Failed to fetch pomodoro settings:', error)
      } finally {
        setLoading(false)
      }
    }
    fetchSettings()
  }, [])

  const handleSave = async () => {
    setSaving(true)
    setSaveStatus('saving')
    try {
      const res = await fetch('/api/settings/pomodoro', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      })
      if (res.ok) {
        setSaveStatus('saved')
      } else {
        setSaveStatus('error')
      }
    } catch (error) {
      console.error('Failed to save pomodoro settings:', error)
      setSaveStatus('error')
    } finally {
      setSaving(false)
    }
  }

  const handleChange = <K extends keyof PomodoroSettings>(key: K, value: PomodoroSettings[K]) => {
    setSettings(prev => ({ ...prev, [key]: value }))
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
          <h2 className="text-lg font-semibold text-gray-100">Pomodoro</h2>
          <p className="text-sm text-gray-500">Focus timer settings</p>
        </div>
        <SyncStatusBadge status={saveStatus} />
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-gray-200">Enable Pomodoro</h3>
            <button
              onClick={() => handleChange('isEnabled', !settings.isEnabled)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                settings.isEnabled ? 'bg-blue-600' : 'bg-gray-700'
              }`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                settings.isEnabled ? 'translate-x-6' : 'translate-x-1'
              }`} />
            </button>
          </div>
        </CardHeader>
      </Card>

      {settings.isEnabled && (
        <>
          <Card>
            <CardHeader>
              <h3 className="text-sm font-medium text-gray-200">Work Session</h3>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm text-gray-300 mb-2">Duration</label>
                <div className="flex items-center gap-4">
                  <Input
                    type="range"
                    min={1}
                    max={120}
                    value={Math.floor(settings.workSeconds / 60)}
                    onChange={(e) => handleChange('workSeconds', parseInt(e.target.value) * 60)}
                    className="flex-1"
                  />
                  <span className="text-sm text-gray-300 w-16">
                    {Math.floor(settings.workSeconds / 60)} min
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h3 className="text-sm font-medium text-gray-200">Rest Session</h3>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm text-gray-300 mb-2">Duration</label>
                <div className="flex items-center gap-4">
                  <Input
                    type="range"
                    min={1}
                    max={30}
                    value={Math.floor(settings.restSeconds / 60)}
                    onChange={(e) => handleChange('restSeconds', parseInt(e.target.value) * 60)}
                    className="flex-1"
                  />
                  <span className="text-sm text-gray-300 w-16">
                    {Math.floor(settings.restSeconds / 60)} min
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h3 className="text-sm font-medium text-gray-200">Cycles</h3>
            </CardHeader>
            <CardContent>
              <div>
                <label className="block text-sm text-gray-300 mb-2">Work cycles before long break</label>
                <Input
                  type="number"
                  min={1}
                  max={10}
                  value={settings.frequency}
                  onChange={(e) => handleChange('frequency', parseInt(e.target.value) || 1)}
                  className="w-24"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h3 className="text-sm font-medium text-gray-200">Sounds</h3>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm text-gray-300 mb-2">After work session</label>
                <select
                  value={settings.soundAfterWork}
                  onChange={(e) => handleChange('soundAfterWork', e.target.value)}
                  className="w-full max-w-xs px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-gray-100"
                >
                  {soundOptions.map(sound => (
                    <option key={sound} value={sound}>{sound}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm text-gray-300 mb-2">After rest session</label>
                <select
                  value={settings.soundAfterRest}
                  onChange={(e) => handleChange('soundAfterRest', e.target.value)}
                  className="w-full max-w-xs px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-gray-100"
                >
                  {soundOptions.map(sound => (
                    <option key={sound} value={sound}>{sound}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm text-gray-300 mb-2">After finishing all cycles</label>
                <select
                  value={settings.soundAfterFinish}
                  onChange={(e) => handleChange('soundAfterFinish', e.target.value)}
                  className="w-full max-w-xs px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-gray-100"
                >
                  {soundOptions.map(sound => (
                    <option key={sound} value={sound}>{sound}</option>
                  ))}
                </select>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      <div className="flex justify-end">
        <Button onClick={handleSave} loading={saving}>
          Save Changes
        </Button>
      </div>
    </div>
  )
}
