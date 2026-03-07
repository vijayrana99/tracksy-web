export interface SyncSettingsInput {
  blockedDomains?: string[];
  timeRestrictions?: Array<{ domain: string; limitSeconds: number }>;
  timeNotifications?: Array<{
    domain: string;
    thresholdSeconds: number;
    customMessage?: string;
  }>;
  blockDeferrals?: Array<{ domain: string; deferredUntil: Date }>;
  preferences?: {
    nightMode?: boolean;
    viewTimeInBadge?: boolean;
    inactivityIntervalS?: number;
    dailyNotificationEnabled?: boolean;
    dailyNotificationTimeMs?: number;
    allowBlockDeferral?: boolean;
    showChangelog?: boolean;
    installDate?: Date;
    timezone?: string;
    aiSuggestionsEnabled?: boolean;
    suggestionAggressiveness?: number;
    maxNudgesPerDay?: number;
    quietHoursStart?: string;
    quietHoursEnd?: string;
    preferredChannel?: string;
    wellbeingEnabled?: boolean;
    shareAnonymisedData?: boolean;
    goalsDashboardVisible?: boolean;
    pageLevelTrackingEnabled?: boolean;
  };
  pomodoro?: {
    isEnabled?: boolean;
    workSeconds?: number;
    restSeconds?: number;
    frequency?: number;
    soundAfterWork?: boolean;
    soundAfterRest?: boolean;
    soundAfterFinish?: boolean;
  };
  notifications?: {
    globalMessage?: string;
  };
}

export interface RawSettingsInput {
  preferences?: {
    nightMode?: boolean;
    viewTimeInBadge?: boolean;
    inactivityIntervalS?: number;
    dailyNotificationEnabled?: boolean;
    dailyNotificationTimeMs?: number;
    allowBlockDeferral?: boolean;
    showChangelog?: boolean;
    installDate?: Date;
    timezone?: string;
  };
  blocked?: Array<{ domain: string }>;
  restrictions?: Array<{ domain: string; limitSeconds: number }>;
  notifications?: Array<{
    domain: string;
    thresholdSeconds: number;
    customMessage?: string;
  }>;
  deferrals?: Array<{ domain: string; deferredUntil: Date }>;
  pomodoro?: {
    isEnabled?: boolean;
    workSeconds?: number;
    restSeconds?: number;
    frequency?: number;
    soundAfterWork?: boolean;
    soundAfterRest?: boolean;
    soundAfterFinish?: boolean;
  };
}

export function transformSettingsInput(raw: RawSettingsInput): SyncSettingsInput {
  const transformed: SyncSettingsInput = {};

  if (raw.preferences) {
    transformed.preferences = raw.preferences;
  }

  if (raw.blocked) {
    transformed.blockedDomains = raw.blocked.map((b: { domain: string }) => b.domain);
  }

  if (raw.restrictions) {
    transformed.timeRestrictions = raw.restrictions.map((r: { domain: string; limitSeconds: number }) => ({
      domain: r.domain,
      limitSeconds: r.limitSeconds,
    }));
  }

  if (raw.notifications) {
    transformed.timeNotifications = raw.notifications.map((n: { domain: string; thresholdSeconds: number; customMessage?: string }) => ({
      domain: n.domain,
      thresholdSeconds: n.thresholdSeconds,
      customMessage: n.customMessage,
    }));
  }

  if (raw.deferrals) {
    transformed.blockDeferrals = raw.deferrals.map((d: { domain: string; deferredUntil: Date }) => ({
      domain: d.domain,
      deferredUntil: d.deferredUntil,
    }));
  }

  if (raw.pomodoro) {
    transformed.pomodoro = raw.pomodoro;
  }

  return transformed;
}
