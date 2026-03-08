function required(key: string): string {
  const val = process.env[key]
  if (!val) {
    const isClient = typeof window !== 'undefined'
    throw new Error(`[config] Required environment variable missing: ${key} (isClient: ${isClient})`)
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

export function parseDurationToSeconds(duration: string): number {
  const match = duration.match(/^(\d+)([smhd])$/)
  if (!match) {
    throw new Error(`[config] Invalid duration format: ${duration}. Use format like "15m", "2h", "1d"`)
  }
  const value = parseInt(match[1], 10)
  const unit = match[2]
  switch (unit) {
    case 's': return value
    case 'm': return value * 60
    case 'h': return value * 60 * 60
    case 'd': return value * 60 * 60 * 24
    default: return value
  }
}

export const config = {
  app: {
    name: optional('APP_NAME', 'Tracksy'),
    url: optional('APP_URL', 'http://localhost:3000'),
    isDev: optional('NODE_ENV', 'development') === 'development',
    isProd: optional('NODE_ENV', 'development') === 'production',
  },
  db: {
    get url() { return required('DATABASE_URL') },
    poolMax: num('DATABASE_POOL_MAX', 20),
    connectTimeout: num('DATABASE_CONNECT_TIMEOUT', 10),
  },
  auth: {
    jwtSecret: required('JWT_SECRET'),
    accessExpires: optional('JWT_ACCESS_EXPIRES', '720m'),
    refreshExpires: optional('JWT_REFRESH_EXPIRES', '90d'),
  },
  google: {
    clientId: optional('GOOGLE_CLIENT_ID', ''),
    clientSecret: optional('GOOGLE_CLIENT_SECRET', ''),
  },
  sync: {
    flushIntervalMs: num('SYNC_FLUSH_INTERVAL_MS', 8000),
    maxDailyRows: num('SYNC_MAX_DAILY_ROWS', 500),
    maxIntervalRows: num('SYNC_MAX_INTERVAL_ROWS', 2000),
    maxMigrationSites: num('SYNC_MAX_MIGRATION_SITES', 10000),
  },
  settingsPollIntervalMs: num('SETTINGS_POLL_INTERVAL_MS', 60000),
  rateLimit: {
    syncPerMinute: num('RATE_LIMIT_SYNC_PER_MINUTE', 20),
    authPerMinute: num('RATE_LIMIT_AUTH_PER_MINUTE', 10),
  },
  pagination: {
    defaultSize: num('DEFAULT_PAGE_SIZE', 50),
    maxSize: num('MAX_PAGE_SIZE', 200),
  },
  cors: {
    allowedOrigins: optional('CORS_ALLOWED_ORIGINS', 'http://localhost:3000')
      .split(',').map(s => s.trim()),
  },
  features: {
    registration: flag('FEATURE_REGISTRATION', true),
    googleAuth: flag('FEATURE_GOOGLE_AUTH', true),
    emailVerification: flag('FEATURE_EMAIL_VERIFICATION', false),
    siteCategories: flag('FEATURE_SITE_CATEGORIES', true),
    pomodoroSessions: flag('FEATURE_POMODORO_SESSIONS', true),
    dataExport: flag('FEATURE_DATA_EXPORT', true),
    goals: flag('FEATURE_GOALS', true),
    aiSuggestions: flag('FEATURE_AI_SUGGESTIONS', true),
    focusBlocks: flag('FEATURE_FOCUS_BLOCKS', true),
    calendarSync: flag('FEATURE_CALENDAR_SYNC', false),
    wellbeing: flag('FEATURE_WELLBEING', false),
    pageLevelTracking: flag('FEATURE_PAGE_LEVEL_TRACKING', false),
    sessionIntents: flag('FEATURE_SESSION_INTENTS', false),
  },
  ai: {
    suggestionCooldownHours: num('AI_SUGGESTION_COOLDOWN_HOURS', 24),
    maxWeeklyInsights: num('AI_MAX_WEEKLY_INSIGHTS', 5),
    distractionThresholdMinutes: num('AI_DISTRACTION_THRESHOLD_MINUTES', 30),
    focusThresholdMinutes: num('AI_FOCUS_THRESHOLD_MINUTES', 90),
    maxSuggestionsPerDay: num('AI_MAX_SUGGESTIONS_PER_DAY', 5),
    suggestionRetentionDays: num('AI_SUGGESTION_RETENTION_DAYS', 180),
  },
  focusBlocks: {
    reminderMinutes: num('FOCUS_BLOCK_REMINDER_MINUTES', 10),
  },
  retention: {
    notificationDeliveryDays: num('RETENTION_NOTIFICATION_DELIVERY_DAYS', 90),
    pageVisitsDays: num('RETENTION_PAGE_VISITS_DAYS', 30),
  },
  calendar: {
    encryptionKey: optional('CALENDAR_ENCRYPTION_KEY', ''),
  },
} as const

export type Config = typeof config
