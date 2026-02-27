'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { Badge } from '@/components/ui/Badge'
import { ConfirmModal } from '@/components/ui/Modal'

interface User {
  id: string
  email: string
  fullName?: string
  avatarUrl?: string
  emailVerified: boolean
  timezone: string
}

interface Device {
  id: string
  deviceId: string
  deviceName?: string
  userAgent?: string
  lastSeen: string
  createdAt: string
}

export default function AccountPage() {
  const [user, setUser] = useState<User | null>(null)
  const [devices, setDevices] = useState<Device[]>([])
  const [loading, setLoading] = useState(true)
  const [savingProfile, setSavingProfile] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)
  
  const [fullName, setFullName] = useState('')
  const [timezone, setTimezone] = useState('UTC')
  
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')
  
  const [showDeleteDataModal, setShowDeleteDataModal] = useState(false)
  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    async function fetchData() {
      try {
        const [userRes, devicesRes] = await Promise.all([
          fetch('/api/auth/me'),
          fetch('/api/stats/devices'),
        ])
        
        if (userRes.ok) {
          const userData = await userRes.json()
          setUser(userData.user)
          setFullName(userData.user.fullName || '')
          setTimezone(userData.user.timezone || 'UTC')
        }
        
        if (devicesRes.ok) {
          const devicesData = await devicesRes.json()
          setDevices(devicesData.devices || [])
        }
      } catch (error) {
        console.error('Failed to fetch data:', error)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const handleUpdateProfile = async () => {
    setSavingProfile(true)
    try {
      const res = await fetch('/api/account/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, timezone }),
      })
      if (res.ok) {
        const data = await res.json()
        setUser(data.user)
      }
    } catch (error) {
      console.error('Failed to update profile:', error)
    } finally {
      setSavingProfile(false)
    }
  }

  const handleChangePassword = async () => {
    setPasswordError('')
    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match')
      return
    }
    if (newPassword.length < 8) {
      setPasswordError('Password must be at least 8 characters')
      return
    }

    setChangingPassword(true)
    try {
      const res = await fetch('/api/account/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      })
      if (res.ok) {
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
      } else {
        const data = await res.json()
        setPasswordError(data.error || 'Failed to change password')
      }
    } catch (error) {
      console.error('Failed to change password:', error)
    } finally {
      setChangingPassword(false)
    }
  }

  const handleRevokeDevice = async (deviceId: string) => {
    try {
      const res = await fetch(`/api/stats/devices/${deviceId}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        setDevices(devices.filter(d => d.deviceId !== deviceId))
      }
    } catch (error) {
      console.error('Failed to revoke device:', error)
    }
  }

  const handleDeleteData = async () => {
    setDeleting(true)
    try {
      await fetch('/api/stats/data', { method: 'DELETE' })
      setShowDeleteDataModal(false)
    } catch (error) {
      console.error('Failed to delete data:', error)
    } finally {
      setDeleting(false)
    }
  }

  const handleDeleteAccount = async () => {
    setDeleting(true)
    try {
      await fetch('/api/account', { 
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: currentPassword }),
      })
      window.location.href = '/login'
    } catch (error) {
      console.error('Failed to delete account:', error)
    } finally {
      setDeleting(false)
    }
  }

  const handleExportData = async (format: 'csv' | 'json') => {
    const from = new Date()
    from.setDate(from.getDate() - 30)
    const to = new Date()
    
    const url = `/api/stats/export?from=${from.toISOString().split('T')[0]}&to=${to.toISOString().split('T')[0]}&format=${format}`
    window.open(url, '_blank')
  }

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-2 border-blue-500 border-t-transparent rounded-full" />
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6 max-w-4xl">
      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Manage your account information</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm text-gray-300 mb-1.5">Email</label>
            <Input value={user?.email || ''} disabled />
            <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
          </div>
          <div>
            <label className="block text-sm text-gray-300 mb-1.5">Full Name</label>
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your name" />
          </div>
          <div>
            <label className="block text-sm text-gray-300 mb-1.5">Timezone</label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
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
          <Button onClick={handleUpdateProfile} loading={savingProfile}>
            Save Profile
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Password</CardTitle>
          <CardDescription>Change your password</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm text-gray-300 mb-1.5">Current Password</label>
            <Input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm text-gray-300 mb-1.5">New Password</label>
            <Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm text-gray-300 mb-1.5">Confirm New Password</label>
            <Input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
          </div>
          {passwordError && <p className="text-sm text-red-400">{passwordError}</p>}
          <Button onClick={handleChangePassword} loading={changingPassword} disabled={!currentPassword || !newPassword}>
            Change Password
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Connected Devices</CardTitle>
          <CardDescription>Devices that have access to your account</CardDescription>
        </CardHeader>
        <CardContent>
          {devices.length > 0 ? (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeader>Device</TableHeader>
                  <TableHeader>Last Seen</TableHeader>
                  <TableHeader></TableHeader>
                </TableRow>
              </TableHead>
              <TableBody>
                {devices.map((device) => (
                  <TableRow key={device.deviceId}>
                    <TableCell>
                      <div>
                        <p className="font-medium text-gray-200">{device.deviceName || 'Unknown Device'}</p>
                        <p className="text-xs text-gray-500">{device.userAgent || 'Unknown browser'}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      {new Date(device.lastSeen).toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" onClick={() => handleRevokeDevice(device.deviceId)}>
                        Revoke
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-sm text-gray-500">No connected devices</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Export Data</CardTitle>
          <CardDescription>Download your tracking data</CardDescription>
        </CardHeader>
        <CardContent className="flex gap-4">
          <Button variant="secondary" onClick={() => handleExportData('csv')}>
            Export as CSV
          </Button>
          <Button variant="secondary" onClick={() => handleExportData('json')}>
            Export as JSON
          </Button>
        </CardContent>
      </Card>

      <Card className="border-red-500/20">
        <CardHeader>
          <CardTitle className="text-red-400">Danger Zone</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-red-500/10 rounded-lg">
            <div>
              <p className="font-medium text-gray-200">Delete all tracking data</p>
              <p className="text-sm text-gray-500">This will delete all your browsing data but keep your account</p>
            </div>
            <Button variant="danger" onClick={() => setShowDeleteDataModal(true)}>
              Delete Data
            </Button>
          </div>
          <div className="flex items-center justify-between p-4 bg-red-500/10 rounded-lg">
            <div>
              <p className="font-medium text-gray-200">Delete account</p>
              <p className="text-sm text-gray-500">This will permanently delete your account and all data</p>
            </div>
            <Button variant="danger" onClick={() => setShowDeleteAccountModal(true)}>
              Delete Account
            </Button>
          </div>
        </CardContent>
      </Card>

      <ConfirmModal
        isOpen={showDeleteDataModal}
        onClose={() => setShowDeleteDataModal(false)}
        onConfirm={handleDeleteData}
        title="Delete all tracking data?"
        message="This action cannot be undone. All your browsing data will be permanently deleted."
        confirmText="Delete Data"
        loading={deleting}
      />

      <ConfirmModal
        isOpen={showDeleteAccountModal}
        onClose={() => setShowDeleteAccountModal(false)}
        onConfirm={handleDeleteAccount}
        title="Delete your account?"
        message="This action cannot be undone. Your account and all data will be permanently deleted."
        confirmText="Delete Account"
        loading={deleting}
      />
    </div>
  )
}
