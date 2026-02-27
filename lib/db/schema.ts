import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  emailVerified: timestamp('email_verified', { withTimezone: true }),
  passwordHash: text('password_hash'),
  fullName: text('full_name'),
  avatarUrl: text('avatar_url'),
  timezone: text('timezone'),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const oauthAccounts = pgTable('oauth_accounts', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  provider: text('provider').notNull(),
  providerUid: text('provider_uid').notNull(),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  tokenExpiresAt: timestamp('token_expires_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const emailVerifications = pgTable('email_verifications', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  token: text('token').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  usedAt: timestamp('used_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const passwordResets = pgTable('password_resets', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  usedAt: timestamp('used_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const refreshTokens = pgTable('refresh_tokens', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull(),
  deviceId: text('device_id'),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  lastUsed: timestamp('last_used', { withTimezone: true }),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  userIdIdx: index('refresh_tokens_user_id_idx').on(table.userId),
}));

export const trackedSites = pgTable('tracked_sites', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  domain: text('domain').notNull(),
  faviconUrl: text('favicon_url'),
  totalSeconds: integer('total_seconds').notNull().default(0),
  totalVisits: integer('total_visits').notNull().default(0),
  firstSeen: timestamp('first_seen', { withTimezone: true }).notNull(),
  lastSeen: timestamp('last_seen', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  userDomainIdx: uniqueIndex('tracked_sites_user_domain_idx').on(table.userId, table.domain),
}));

export const dailyActivity = pgTable('daily_activity', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  domain: text('domain').notNull(),
  date: timestamp('date', { withTimezone: true }).notNull(),
  timeSeconds: integer('time_seconds').notNull().default(0),
  visitCount: integer('visit_count').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  userDomainDateIdx: uniqueIndex('daily_activity_user_domain_date_idx').on(table.userId, table.domain, table.date),
}));

export const activityIntervals = pgTable('activity_intervals', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  domain: text('domain').notNull(),
  date: timestamp('date', { withTimezone: true }).notNull(),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
  endedAt: timestamp('ended_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  userDomainDateIdx: index('activity_intervals_user_domain_date_idx').on(table.userId, table.domain, table.date),
}));

export const hourlyActivity = pgTable('hourly_activity', {
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  domain: text('domain').notNull(),
  date: timestamp('date', { withTimezone: true }).notNull(),
  hour: integer('hour').notNull(),
  timeSeconds: integer('time_seconds').notNull().default(0),
  sessionCount: integer('session_count').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  pk: primaryKey({ columns: [table.userId, table.domain, table.date, table.hour] }),
}));

export const userPreferences = pgTable('user_preferences', {
  userId: uuid('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  nightMode: boolean('night_mode').notNull().default(false),
  viewTimeInBadge: boolean('view_time_in_badge').notNull().default(true),
  inactivityIntervalS: integer('inactivity_interval_s').notNull().default(300),
  dailyNotificationEnabled: boolean('daily_notification_enabled').notNull().default(false),
  dailyNotificationTimeMs: integer('daily_notification_time_ms').notNull().default(64800000),
  allowBlockDeferral: boolean('allow_block_deferral').notNull().default(true),
  showChangelog: boolean('show_changelog').notNull().default(true),
  installDate: timestamp('install_date', { withTimezone: true }),
  timezone: text('timezone'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const notificationSettings = pgTable('notification_settings', {
  userId: uuid('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  globalMessage: text('global_message'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const blockedDomains = pgTable('blocked_domains', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  domain: text('domain').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  userDomainIdx: uniqueIndex('blocked_domains_user_domain_idx').on(table.userId, table.domain),
}));

export const timeRestrictions = pgTable('time_restrictions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  domain: text('domain').notNull(),
  limitSeconds: integer('limit_seconds').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  userDomainIdx: uniqueIndex('time_restrictions_user_domain_idx').on(table.userId, table.domain),
}));

export const timeNotifications = pgTable('time_notifications', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  domain: text('domain').notNull(),
  thresholdSeconds: integer('threshold_seconds').notNull(),
  customMessage: text('custom_message'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  userDomainIdx: uniqueIndex('time_notifications_user_domain_idx').on(table.userId, table.domain),
}));

export const blockDeferrals = pgTable('block_deferrals', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  domain: text('domain').notNull(),
  deferredUntil: timestamp('deferred_until', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  userDomainIdx: index('block_deferrals_user_domain_idx').on(table.userId, table.domain),
}));

export const pomodoroSettings = pgTable('pomodoro_settings', {
  userId: uuid('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  isEnabled: boolean('is_enabled').notNull().default(false),
  workSeconds: integer('work_seconds').notNull().default(1500),
  restSeconds: integer('rest_seconds').notNull().default(300),
  frequency: integer('frequency').notNull().default(4),
  soundAfterWork: boolean('sound_after_work').notNull().default(true),
  soundAfterRest: boolean('sound_after_rest').notNull().default(true),
  soundAfterFinish: boolean('sound_after_finish').notNull().default(true),
  currentSessionStart: timestamp('current_session_start', { withTimezone: true }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const siteCategories = pgTable('site_categories', {
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  domain: text('domain').notNull(),
  category: text('category').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  pk: primaryKey({ columns: [table.userId, table.domain] }),
}));

export const pomodoroSessions = pgTable('pomodoro_sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
  endedAt: timestamp('ended_at', { withTimezone: true }),
  cyclesCompleted: integer('cycles_completed').notNull().default(0),
  cyclesTarget: integer('cycles_target').notNull().default(4),
  workSeconds: integer('work_seconds').notNull().default(1500),
  restSeconds: integer('rest_seconds').notNull().default(300),
  status: text('status').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  userIdIdx: index('pomodoro_sessions_user_id_idx').on(table.userId),
}));

export const extensionMetadata = pgTable('extension_metadata', {
  userId: uuid('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  reviewDate: timestamp('review_date', { withTimezone: true }),
  reviewPromptAt: timestamp('review_prompt_at', { withTimezone: true }),
  promoFlags: jsonb('promo_flags'),
  rawMetadata: jsonb('raw_metadata'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const syncDevices = pgTable('sync_devices', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  deviceId: text('device_id').notNull(),
  deviceName: text('device_name'),
  userAgent: text('user_agent'),
  lastSeen: timestamp('last_seen', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  userDeviceIdIdx: uniqueIndex('sync_devices_user_device_id_idx').on(table.userId, table.deviceId),
}));

export const syncLog = pgTable('sync_log', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  deviceId: text('device_id').notNull(),
  syncedAt: timestamp('synced_at', { withTimezone: true }).notNull(),
  status: text('status').notNull(),
  rowsUpserted: integer('rows_upserted').notNull().default(0),
  payloadBytes: integer('payload_bytes'),
  errorMessage: text('error_message'),
}, (table) => ({
  userDeviceIdx: index('sync_log_user_device_idx').on(table.userId, table.deviceId),
}));
