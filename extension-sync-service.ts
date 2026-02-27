/**
 * extension-sync-service.ts — Tracksy Cloud Sync Layer
 *
 * Drop into the extension's src/ directory.
 * Set API_BASE below to your deployed Tracksy app URL before building.
 *
 * Integration (in src/background.ts):
 *   import { initSync, stopSync, saveTokens, recordTick,
 *            recordVisit, recordInterval, markSettingsChanged } from './sync-service'
 *
 *   // After login:
 *   await saveTokens(accessToken, refreshToken)
 *   await initSync()
 *
 *   // In trackTime() every second:
 *   recordTick(domain, todayDateString())
 *
 *   // On domain change:
 *   recordVisit(newDomain, date)
 *   recordInterval(prevDomain, date, intervalStart, intervalEnd)
 *
 *   // In storage.onChanged listener:
 *   markSettingsChanged()
 *
 *   // On logout:
 *   await stopSync()
 */

const API_BASE = 'https://your-tracksy-app.example.com'

const STORAGE_KEYS = {
  REFRESH_TOKEN: 'wt_refresh_token',
  DEVICE_ID: 'wt_device_id',
  MIGRATED: 'wt_migrated',
  SETTINGS_TS: 'wt_settings_ts',
} as const

interface DailyActivity {
  domain: string
  date: string
  timeSeconds: number
  visitCount: number
}

interface IntervalData {
  domain: string
  date: string
  startedAt: string
  endedAt: string | null
}

interface PendingData {
  daily: Map<string, DailyActivity>
  intervals: IntervalData[]
}

let accessToken = ''
let refreshTokenVal = ''
let deviceId = ''
let isSyncing = false
let syncIntervalId: ReturnType<typeof setInterval> | null = null
let settingsPollIntervalId: ReturnType<typeof setInterval> | null = null
let pendingData: PendingData = {
  daily: new Map(),
  intervals: [],
}
let snapshotData: PendingData | null = null

function getDeviceId(): Promise<string> {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.DEVICE_ID, (result: Record<string, string>) => {
      if (result[STORAGE_KEYS.DEVICE_ID]) {
        resolve(result[STORAGE_KEYS.DEVICE_ID])
      } else {
        const newId = generateUUID()
        chrome.storage.local.set({ [STORAGE_KEYS.DEVICE_ID]: newId })
        resolve(newId)
      }
    })
  })
}

function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

function todayDateString(): string {
  return new Date().toISOString().split('T')[0] as string
}

export async function saveTokens(access: string, refresh: string): Promise<void> {
  accessToken = access
  refreshTokenVal = refresh
  await new Promise<void>((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEYS.REFRESH_TOKEN]: refresh }, resolve)
  })
}

export async function clearTokens(): Promise<void> {
  accessToken = ''
  refreshTokenVal = ''
  await new Promise<void>((resolve) => {
    chrome.storage.local.remove(STORAGE_KEYS.REFRESH_TOKEN, resolve)
  })
}

export async function initSync(): Promise<void> {
  deviceId = await getDeviceId()
  await runMigrationIfNeeded()
  startSyncLoop()
  startSettingsPoll()
}

export async function stopSync(): Promise<void> {
  if (syncIntervalId !== null) {
    clearInterval(syncIntervalId)
    syncIntervalId = null
  }
  if (settingsPollIntervalId !== null) {
    clearInterval(settingsPollIntervalId)
    settingsPollIntervalId = null
  }
  await flushData()
}

function startSyncLoop(): void {
  if (syncIntervalId !== null) return
  syncIntervalId = setInterval(() => {
    flushData().catch(console.error)
  }, 8000)
}

function startSettingsPoll(): void {
  if (settingsPollIntervalId !== null) return
  settingsPollIntervalId = setInterval(() => {
    pollSettings().catch(console.error)
  }, 60000)
  pollSettings().catch(console.error)
}

export function recordTick(domain: string, date: string): void {
  const key = `${domain}|${date}`
  const existing = pendingData.daily.get(key)
  if (existing) {
    existing.timeSeconds += 1
  } else {
    pendingData.daily.set(key, {
      domain: cleanDomain(domain),
      date,
      timeSeconds: 1,
      visitCount: 0,
    })
  }
}

export function recordVisit(domain: string, date: string): void {
  const key = `${domain}|${date}`
  const existing = pendingData.daily.get(key)
  if (existing) {
    existing.visitCount += 1
  } else {
    pendingData.daily.set(key, {
      domain: cleanDomain(domain),
      date,
      timeSeconds: 0,
      visitCount: 1,
    })
  }
}

export function recordInterval(
  domain: string,
  date: string,
  startedAt: string,
  endedAt: string | null
): void {
  pendingData.intervals.push({
    domain: cleanDomain(domain),
    date,
    startedAt,
    endedAt,
  })
}

export function markSettingsChanged(): void {
  // Settings are polled automatically
}

function cleanDomain(raw: string): string {
  try {
    const url = raw.startsWith('http') ? new URL(raw) : new URL('https://' + raw)
    return url.hostname.replace(/^www\./i, '').toLowerCase()
  } catch {
    const parts = raw.split('/')
    return parts[0]!.split('?')[0]!.split('#')[0]!.toLowerCase()
  }
}

async function flushData(): Promise<void> {
  if (isSyncing || pendingData.daily.size === 0) return

  snapshotData = {
    daily: new Map(pendingData.daily),
    intervals: [...pendingData.intervals],
  }
  pendingData = { daily: new Map(), intervals: [] }

  const dailyActivity = Array.from(snapshotData.daily.values())
  const intervals = snapshotData.intervals

  try {
    const response = await fetch(`${API_BASE}/api/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        deviceId,
        dailyActivity,
        intervals,
      }),
    })

    if (response.ok) {
      snapshotData = null
    } else if (response.status === 401) {
      const refreshed = await refreshAccessToken()
      if (refreshed) {
        const retryResponse = await fetch(`${API_BASE}/api/sync`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            deviceId,
            dailyActivity,
            intervals,
          }),
        })
        if (!retryResponse.ok) {
          mergeSnapshotBack()
        }
      } else {
        mergeSnapshotBack()
        await stopSync()
      }
    } else {
      mergeSnapshotBack()
    }
  } catch (error) {
    console.error('Sync failed:', error)
    mergeSnapshotBack()
  }
}

function mergeSnapshotBack(): void {
  if (!snapshotData) return
  snapshotData.daily.forEach((value: DailyActivity, key: string) => {
    const existing = pendingData.daily.get(key)
    if (existing) {
      existing.timeSeconds += value.timeSeconds
      existing.visitCount += value.visitCount
    } else {
      pendingData.daily.set(key, value)
    }
  })
  pendingData.intervals = [...pendingData.intervals, ...snapshotData.intervals]
  snapshotData = null
}

async function refreshAccessToken(): Promise<boolean> {
  if (!refreshTokenVal) return false

  try {
    const response = await fetch(`${API_BASE}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: refreshTokenVal, deviceId }),
    })

    if (response.ok) {
      const data = await response.json()
      accessToken = data.accessToken
      return true
    }
  } catch (error) {
    console.error('Token refresh failed:', error)
  }

  return false
}

async function pollSettings(): Promise<void> {
  try {
    const response = await fetch(`${API_BASE}/api/settings`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })

    if (!response.ok) return

    const data = await response.json()
    const localTs = await getLocalSettingsTimestamp()

    if (!localTs || new Date(data.updatedAt) > new Date(localTs)) {
      await applySettings(data)
      await setLocalSettingsTimestamp(data.updatedAt)
    }
  } catch (error) {
    console.error('Settings poll failed:', error)
  }
}

async function getLocalSettingsTimestamp(): Promise<string | null> {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.SETTINGS_TS, (result: Record<string, string>) => {
      resolve(result[STORAGE_KEYS.SETTINGS_TS] || null)
    })
  })
}

async function setLocalSettingsTimestamp(ts: string): Promise<void> {
  await new Promise<void>((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEYS.SETTINGS_TS]: ts }, resolve)
  })
}

async function applySettings(settings: Record<string, unknown>): Promise<void> {
  const prefs = settings.preferences as Record<string, unknown> | undefined
  const storageChanges: Record<string, unknown> = {}

  if (prefs) {
    if (prefs.nightMode !== undefined) storageChanges.night_mode = prefs.nightMode
    if (prefs.viewTimeInBadge !== undefined) storageChanges.view_time_in_badge = prefs.viewTimeInBadge
    if (prefs.inactivityIntervalS !== undefined) storageChanges.inactivity_interval = prefs.inactivityIntervalS
    if (prefs.dailyNotificationEnabled !== undefined) storageChanges.daily_notification = prefs.dailyNotificationEnabled
    if (prefs.dailyNotificationTimeMs !== undefined) storageChanges['daily-summary-notification-time'] = prefs.dailyNotificationTimeMs
    if (prefs.allowBlockDeferral !== undefined) storageChanges.view_block_deferral = prefs.allowBlockDeferral
  }

  if (settings.notificationMessage !== undefined) {
    storageChanges.notification_message = settings.notificationMessage
  }

  if (Array.isArray(settings.blockedDomains)) {
    storageChanges.black_list = settings.blockedDomains
  }

  if (Array.isArray(settings.timeRestrictions)) {
    storageChanges.restriction_list = (settings.timeRestrictions as Array<{ domain: string; limitSeconds: number }>).map((r) => ({
      domain: r.domain,
      time: r.limitSeconds,
    }))
  }

  if (Array.isArray(settings.timeNotifications)) {
    storageChanges.notification_list = (settings.timeNotifications as Array<{ domain: string; thresholdSeconds: number }>).map((n) => ({
      domain: n.domain,
      time: n.thresholdSeconds,
    }))
  }

  if (Array.isArray(settings.blockDeferrals)) {
    storageChanges.view_block_deferral_time = (settings.blockDeferrals as Array<{ domain: string; deferredUntil: string }>).map((d) => ({
      domain: d.domain,
      time: new Date(d.deferredUntil).getTime(),
    }))
  }

  const pomodoro = settings.pomodoro as Record<string, unknown> | undefined
  if (pomodoro) {
    if (pomodoro.isEnabled !== undefined) storageChanges['is-pomodoro-enabled'] = pomodoro.isEnabled
    if (pomodoro.workSeconds !== undefined) storageChanges['pomodoro-interval-work'] = pomodoro.workSeconds
    if (pomodoro.restSeconds !== undefined) storageChanges['pomodoro-interval-rest'] = pomodoro.restSeconds
    if (pomodoro.frequency !== undefined) storageChanges['pomodoro-frequency'] = pomodoro.frequency
    if (pomodoro.soundAfterWork !== undefined) storageChanges['pomodoro-audio-after-work'] = pomodoro.soundAfterWork
    if (pomodoro.soundAfterRest !== undefined) storageChanges['pomodoro-audio-after-rest'] = pomodoro.soundAfterRest
    if (pomodoro.soundAfterFinish !== undefined) storageChanges['pomodoro-audio-after-finished'] = pomodoro.soundAfterFinish
  }

  await new Promise<void>((resolve) => {
    chrome.storage.local.set(storageChanges, resolve)
  })
}

async function runMigrationIfNeeded(): Promise<void> {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.MIGRATED, async (result: Record<string, boolean>) => {
      if (result[STORAGE_KEYS.MIGRATED]) {
        resolve()
        return
      }

      try {
        const storage = await getAllStorage()
        const payload = buildMigrationPayload(storage)
        
        const response = await fetch(`${API_BASE}/api/sync/migrate`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify(payload),
        })

        if (response.ok) {
          await new Promise<void>((res) => {
            chrome.storage.local.set({ [STORAGE_KEYS.MIGRATED]: true }, res)
          })
        }
      } catch (error) {
        console.error('Migration failed:', error)
      }

      resolve()
    })
  })
}

function getAllStorage(): Promise<Record<string, unknown>> {
  return new Promise((resolve) => {
    chrome.storage.local.get(null, (result) => {
      resolve(result as Record<string, unknown>)
    })
  })
}

interface TabData {
  url?: string
  domain?: string
  favicon?: string
  summaryTime?: number
  counter?: number
  days?: Array<{ date: string; summary: number; counter: number }>
}

interface TimeIntervalData {
  domain?: string
  day?: string
  intervals?: string[]
}

function buildMigrationPayload(storage: Record<string, unknown>): Record<string, unknown> {
  const tabs = (storage.tabs as TabData[]) || []
  const timeInterval = (storage.time_interval as TimeIntervalData[]) || []

  const trackedSites = tabs.map((t) => ({
    domain: cleanDomain(t.url || t.domain || ''),
    faviconUrl: t.favicon,
    totalSeconds: t.summaryTime || 0,
    totalVisits: t.counter || 0,
    firstSeen: t.days?.[0]?.date,
    lastSeen: t.days?.[t.days.length - 1]?.date,
  }))

  const dailyActivity = tabs.flatMap((t) =>
    (t.days || []).map((d) => ({
      domain: cleanDomain(t.url || t.domain || ''),
      date: d.date,
      timeSeconds: d.summary,
      visitCount: d.counter,
    }))
  )

  const intervals = timeInterval.flatMap((e) =>
    (e.intervals || []).map((s) => {
      const [start, end] = s.split('-')
      return {
        domain: e.domain,
        date: e.day,
        startedAt: start,
        endedAt: end || null,
      }
    })
  )

  const blockedDomains = (storage.black_list as string[]) || []
  const timeRestrictions = ((storage.restriction_list as Array<{ domain: string; time: number }>) || []).map((r) => ({
    domain: r.domain,
    limitSeconds: r.time,
  }))
  const timeNotifications = ((storage.notification_list as Array<{ domain: string; time: number }>) || []).map((n) => ({
    domain: n.domain,
    thresholdSeconds: n.time,
  }))

  const promoFlags: Record<string, unknown> = {}
  for (const key of Object.keys(storage)) {
    if (key.startsWith('promo-') || key.startsWith('review_')) {
      promoFlags[key] = storage[key]
    }
  }

  return {
    trackedSites,
    dailyActivity,
    intervals,
    settings: {
      preferences: {
        nightMode: storage.night_mode,
        viewTimeInBadge: storage.view_time_in_badge,
        inactivityIntervalS: storage.inactivity_interval,
        dailyNotificationEnabled: storage.daily_notification,
        dailyNotificationTimeMs: storage['daily-summary-notification-time'],
        allowBlockDeferral: storage.view_block_deferral,
      },
      notificationMessage: storage.notification_message,
      blockedDomains,
      timeRestrictions,
      timeNotifications,
      pomodoro: {
        isEnabled: storage['is-pomodoro-enabled'],
        workSeconds: storage['pomodoro-interval-work'],
        restSeconds: storage['pomodoro-interval-rest'],
        frequency: storage['pomodoro-frequency'],
        soundAfterWork: storage['pomodoro-audio-after-work'],
        soundAfterRest: storage['pomodoro-audio-after-rest'],
        soundAfterFinish: storage['pomodoro-audio-after-finished'],
      },
    },
    metadata: {
      reviewDate: storage.review_date,
      reviewPromptAt: storage.review_prompt_at,
      promoFlags,
    },
  }
}
