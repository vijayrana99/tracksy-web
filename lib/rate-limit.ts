import { config } from './config'

interface RateLimitEntry {
  count: number
  resetAt: number
}

const rateLimitStore = new Map<string, RateLimitEntry>()

const WINDOW_MS = 60 * 1000 // 1 minute

export interface RateLimitResult {
  success: boolean
  remaining: number
  resetAt: number
}

export function rateLimit(key: string, limit: number): RateLimitResult {
  const now = Date.now()
  const entry = rateLimitStore.get(key)

  if (!entry || now > entry.resetAt) {
    rateLimitStore.set(key, {
      count: 1,
      resetAt: now + WINDOW_MS,
    })
    return {
      success: true,
      remaining: limit - 1,
      resetAt: now + WINDOW_MS,
    }
  }

  if (entry.count >= limit) {
    return {
      success: false,
      remaining: 0,
      resetAt: entry.resetAt,
    }
  }

  entry.count++
  return {
    success: true,
    remaining: limit - entry.count,
    resetAt: entry.resetAt,
  }
}

export function syncRateLimit(key: string): RateLimitResult {
  return rateLimit(key, config.rateLimit.syncPerMinute)
}

export function authRateLimit(key: string): RateLimitResult {
  return rateLimit(key, config.rateLimit.authPerMinute)
}
