function required(key: string): string {
  const val = process.env[key]
  if (!val) {
    const isDev = process.env.NODE_ENV === 'development'
    if (isDev && key === 'DATABASE_URL') {
      return process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/tracksy'
    }
    if (isDev && key === 'JWT_SECRET') {
      return process.env.JWT_SECRET || 'dev-secret-key-for-testing-only'
    }
    throw new Error(`[config] Required environment variable missing: ${key}`)
  }
  return val
}

function optional(key: string, fallback: string): string {
  return process.env[key] ?? fallback
}

function flag(key: string, fallback = false): boolean {
  const val = process.env[key]
  if (val === undefined) return fallback
  return val === 'true'
}

function num(key: string, fallback: number): number {
  const val = process.env[key]
  if (!val) return fallback
  const n = parseInt(val, 10)
  if (isNaN(n)) throw new Error(`[config] ${key} must be an integer, got: ${val}`)
  return n
}

export const config = {
  app: {
    name:   optional('APP_NAME', 'Tracksy'),
    url:    optional('APP_URL', 'http://localhost:3000'),
    isDev:  optional('NODE_ENV', 'development') === 'development',
    isProd: optional('NODE_ENV', 'development') === 'production',
  },
  db: {
    url:            required('DATABASE_URL'),
    poolMax:        num('DATABASE_POOL_MAX', 20),
    connectTimeout: num('DATABASE_CONNECT_TIMEOUT', 10),
  },
  auth: {
    jwtSecret:      required('JWT_SECRET'),
    accessExpires:  optional('JWT_ACCESS_EXPIRES', '15m'),
    refreshExpires: optional('JWT_REFRESH_EXPIRES', '90d'),
  },
  google: {
    clientId:     optional('GOOGLE_CLIENT_ID', ''),
    clientSecret: optional('GOOGLE_CLIENT_SECRET', ''),
  },
  sync: {
    flushIntervalMs:    num('SYNC_FLUSH_INTERVAL_MS', 8000),
    maxDailyRows:       num('SYNC_MAX_DAILY_ROWS', 500),
    maxIntervalRows:    num('SYNC_MAX_INTERVAL_ROWS', 2000),
    maxMigrationSites:  num('SYNC_MAX_MIGRATION_SITES', 10000),
  },
  settingsPollIntervalMs: num('SETTINGS_POLL_INTERVAL_MS', 60000),
  rateLimit: {
    syncPerMinute: num('RATE_LIMIT_SYNC_PER_MINUTE', 20),
    authPerMinute: num('RATE_LIMIT_AUTH_PER_MINUTE', 10),
  },
  pagination: {
    defaultSize: num('DEFAULT_PAGE_SIZE', 50),
    maxSize:     num('MAX_PAGE_SIZE', 200),
  },
  cors: {
    allowedOrigins: optional('CORS_ALLOWED_ORIGINS', 'http://localhost:3000')
      .split(',').map(s => s.trim()),
  },
  features: {
    registration:        flag('FEATURE_REGISTRATION', true),
    googleAuth:          flag('FEATURE_GOOGLE_AUTH', true),
    emailVerification:   flag('FEATURE_EMAIL_VERIFICATION', false),
    siteCategories:      flag('FEATURE_SITE_CATEGORIES', true),
    pomodoroSessions:    flag('FEATURE_POMODORO_SESSIONS', true),
    dataExport:          flag('FEATURE_DATA_EXPORT', true),
  },
} as const

export type Config = typeof config
