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
  aiSuggestionsEnabled: boolean('ai_suggestions_enabled').notNull().default(true),
  suggestionAggressiveness: integer('suggestion_aggressiveness').notNull().default(3),
  maxNudgesPerDay: integer('max_nudges_per_day').notNull().default(5),
  quietHoursStart: text('quiet_hours_start'), // "HH:mm"
  quietHoursEnd: text('quiet_hours_end'),     // "HH:mm"
  preferredChannel: text('preferred_channel').notNull().default('browser'),
  wellbeingEnabled: boolean('wellbeing_enabled').notNull().default(false),
  shareAnonymisedData: boolean('share_anonymised_data').notNull().default(false),
  goalsDashboardVisible: boolean('goals_dashboard_visible').notNull().default(true),
  pageLevelTrackingEnabled: boolean('page_level_tracking_enabled').notNull().default(false),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// ── AI & Goals Tables ────────────────────────────────────────────────────────

export const userGoals = pgTable('user_goals', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  goalType: text('goal_type').notNull(), // daily_limit, weekly_limit, daily_minimum, weekly_minimum, streak
  scope: text('scope').notNull(),    // domain, category, total
  domain: text('domain'),
  category: text('category'),
  targetSeconds: integer('target_seconds'),
  targetDays: integer('target_days'),
  label: text('label'),
  startsOn: timestamp('starts_on', { withTimezone: true }),
  endsOn: timestamp('ends_on', { withTimezone: true }),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  userIdIdx: index('user_goals_user_id_idx').on(table.userId),
}));

export const goalProgress = pgTable('goal_progress', {
  id: uuid('id').primaryKey().defaultRandom(),
  goalId: uuid('goal_id').notNull().references(() => userGoals.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  date: timestamp('date', { withTimezone: true }).notNull(),
  actualValue: integer('actual_value').notNull(), // seconds or days
  targetValue: integer('target_value').notNull(),
  isMet: boolean('is_met').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  goalDateIdx: uniqueIndex('goal_progress_goal_date_idx').on(table.goalId, table.date),
  userIdDateIdx: index('goal_progress_user_id_date_idx').on(table.userId, table.date),
}));

export const focusBlocks = pgTable('focus_blocks', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  label: text('label'),
  status: text('status').notNull().default('scheduled'), // scheduled, active, paused, completed, cancelled
  scheduledStart: timestamp('scheduled_start', { withTimezone: true }).notNull(),
  scheduledEnd: timestamp('scheduled_end', { withTimezone: true }).notNull(),
  actualStart: timestamp('actual_start', { withTimezone: true }),
  actualEnd: timestamp('actual_end', { withTimezone: true }),
  recurrence: text('recurrence').notNull().default('none'), // none, daily, weekdays, weekly
  recurrenceDayOfWeek: integer('recurrence_day_of_week'),
  blockedCategories: jsonb('blocked_categories'),
  blockedDomains: jsonb('blocked_domains'),
  enabled: boolean('enabled').notNull().default(true),
  adherenceScore: integer('adherence_score'), // 0-100
  distractionSeconds: integer('distraction_seconds').default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  userIdIdx: index('focus_blocks_user_id_idx').on(table.userId),
}));

export const aiSuggestions = pgTable('ai_suggestions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  ruleId: text('rule_id').notNull(),
  triggerDomain: text('trigger_domain'),
  title: text('title').notNull(),
  body: text('body').notNull(),
  ctaText: text('cta_text'),
  ctaAction: text('cta_action'),
  status: text('status').notNull().default('pending'), // pending, shown, accepted, dismissed, snoozed, ignored
  shownAt: timestamp('shown_at', { withTimezone: true }),
  acceptedAt: timestamp('accepted_at', { withTimezone: true }),
  dismissedAt: timestamp('dismissed_at', { withTimezone: true }),
  snoozedUntil: timestamp('snoozed_until', { withTimezone: true }),
  feedbackScore: integer('feedback_score'),
  feedbackText: text('feedback_text'),
  postOutcomeSeconds: integer('post_outcome_seconds'), // distraction time after nudge
  generatedAt: timestamp('generated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  userIdIdx: index('ai_suggestions_user_id_idx').on(table.userId),
  statusIdx: index('ai_suggestions_status_idx').on(table.status),
}));

export const notificationDeliveries = pgTable('notification_deliveries', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  suggestionId: uuid('suggestion_id').references(() => aiSuggestions.id, { onDelete: 'set null' }),
  channel: text('channel').notNull(), // browser, email, mobile
  status: text('status').notNull(),  // delivered, failed
  errorMessage: text('error_message'),
  deliveredAt: timestamp('delivered_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  userIdIdx: index('notification_deliveries_user_id_idx').on(table.userId),
}));

export const aiInsights = pgTable('ai_insights', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  weekStart: timestamp('week_start', { withTimezone: true }).notNull(),
  insightType: text('insight_type').notNull(),
  title: text('title').notNull(),
  body: text('body').notNull(),
  metricValue: text('metric_value'),
  metricUnit: text('metric_unit'),
  savedByUser: boolean('saved_by_user').notNull().default(false),
  dismissedAt: timestamp('dismissed_at', { withTimezone: true }),
  generatedAt: timestamp('generated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  userIdWeekIdx: index('ai_insights_user_id_week_idx').on(table.userId, table.weekStart),
}));

export const userBehaviourProfile = pgTable('user_behaviour_profile', {
  userId: uuid('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  persona: text('persona'), // "Productive Morning Person", "Night Owl Distractor"
  avgDailySeconds: integer('avg_daily_seconds'),
  topCategory: text('top_category'),
  mostProductiveHour: integer('most_productive_hour'),
  leastProductiveHour: integer('least_productive_hour'),
  avgFocusScore: integer('avg_focus_score'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const wellbeingCheckins = pgTable('wellbeing_checkins', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  checkedInAt: timestamp('checked_in_at', { withTimezone: true }).notNull().defaultNow(),
  mood: integer('mood').notNull(),   // 1-3
  energy: integer('energy').notNull(), // 1-3
  stress: integer('stress').notNull(), // 1-3
  notes: text('notes'),
  promptedBy: text('prompted_by'), // manual, pomodoro_end, daily_routine
}, (table) => ({
  userIdDateIdx: index('wellbeing_checkins_user_id_date_idx').on(table.userId, table.checkedInAt),
}));

export const calendarIntegrations = pgTable('calendar_integrations', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  provider: text('provider').notNull(), // google, outlook
  email: text('email').notNull(),
  encryptedAccessToken: text('encrypted_access_token').notNull(),
  encryptedRefreshToken: text('encrypted_refresh_token').notNull(),
  tokenExpiresAt: timestamp('token_expires_at', { withTimezone: true }),
  syncEnabled: boolean('sync_enabled').notNull().default(true),
  lastSyncedAt: timestamp('last_synced_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const calendarEvents = pgTable('calendar_events', {
  id: uuid('id').primaryKey().defaultRandom(),
  integrationId: uuid('integration_id').notNull().references(() => calendarIntegrations.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  providerEventId: text('provider_event_id').notNull(),
  startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
  endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
  isBusy: boolean('is_busy').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  integrationEventIdx: uniqueIndex('calendar_events_integration_event_idx').on(table.integrationId, table.providerEventId),
  userTimeIdx: index('calendar_events_user_time_idx').on(table.userId, table.startsAt, table.endsAt),
}));

export const sessionIntents = pgTable('session_intents', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  pomodoroSessionId: uuid('pomodoro_session_id').references(() => pomodoroSessions.id, { onDelete: 'set null' }),
  focusBlockId: uuid('focus_block_id').references(() => focusBlocks.id, { onDelete: 'set null' }),
  intentText: text('intent_text').notNull(),
  targetDomain: text('target_domain'),
  targetCategory: text('target_category'),
  isAchieved: boolean('is_achieved'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const pageVisits = pgTable('page_visits', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  domain: text('domain').notNull(),
  pageCategory: text('page_category').notNull(),
  classifierConfidence: integer('classifier_confidence').notNull(),
  timeSeconds: integer('time_seconds').notNull(),
  visitedDate: timestamp('visited_date', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  userIdDateIdx: index('page_visits_user_id_date_idx').on(table.userId, table.visitedDate),
}));

export const sidebarStats = pgTable('sidebar_stats', {
  userId: uuid('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  goalStreak: integer('goal_streak').notNull().default(0),
  activeFocusBlockId: uuid('active_focus_block_id'),
  pendingSuggestionsCount: integer('pending_suggestions_count').notNull().default(0),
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
  isCustom: boolean('is_custom').notNull().default(false),
  source: text('source').notNull().default('auto'),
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

export const dayAnnotations = pgTable('day_annotations', {
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  date: timestamp('date', { withTimezone: true }).notNull(),
  noteText: text('note_text').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  pk: primaryKey({ columns: [table.userId, table.date] }),
  userDateIdx: index('day_annotations_user_date_idx').on(table.userId, table.date),
}));
