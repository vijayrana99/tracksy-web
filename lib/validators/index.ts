import { z } from 'zod';

export const domainSchema = z.string()
  .min(1, 'Domain is required')
  .max(253, 'Domain too long')
  .regex(/^(?!-)[a-z0-9-]{1,63}(?<!-)(\.(?!-)[a-z0-9-]{1,63}(?<!-))*$/, 'Invalid domain format');

export const auth = {
  register: z.object({
    email: z.string().email(),
    password: z.string().min(8),
    fullName: z.string().optional(),
  }),

  login: z.object({
    email: z.string().email(),
    password: z.string(),
  }),

  google: z.object({
    idToken: z.string(),
    deviceId: z.string().optional(),
  }),

  refresh: z.object({
    refreshToken: z.string(),
    deviceId: z.string().optional(),
  }),

  logout: z.object({
    refreshToken: z.string(),
  }),
};

const dailyActivitySchema = z
  .array(
    z.object({
      domain: domainSchema,
      date: z.string().transform((val) => new Date(val)),
      timeSeconds: z.number().int(),
      visitCount: z.number().int(),
    })
  )
  .optional()

const intervalsSchema = z
  .array(
    z.object({
      domain: domainSchema,
      date: z.string().transform((val) => new Date(val)),
      startedAt: z.string().transform((val) => new Date(val)),
      endedAt: z.string().transform((val) => new Date(val)),
    })
  )
  .optional()

const settingsSchema = z
  .object({
    preferences: z
      .object({
        nightMode: z.boolean().optional(),
        viewTimeInBadge: z.boolean().optional(),
        inactivityIntervalS: z.number().int().optional(),
        dailyNotificationEnabled: z.boolean().optional(),
        dailyNotificationTimeMs: z.number().int().optional(),
        allowBlockDeferral: z.boolean().optional(),
        showChangelog: z.boolean().optional(),
        installDate: z.string().optional().transform((val) => (val ? new Date(val) : undefined)),
        timezone: z.string().optional(),
      })
      .optional(),
    blocked: z
      .array(
        z.object({
          domain: domainSchema,
        })
      )
      .optional(),
    restrictions: z
      .array(
        z.object({
          domain: domainSchema,
          limitSeconds: z.number().int(),
        })
      )
      .optional(),
    notifications: z
      .array(
        z.object({
          domain: domainSchema,
          thresholdSeconds: z.number().int(),
          customMessage: z.string().optional(),
        })
      )
      .optional(),
    deferrals: z
      .array(
        z.object({
          domain: domainSchema,
          deferredUntil: z.string().transform((val) => new Date(val)),
        })
      )
      .optional(),
    pomodoro: z
      .object({
        isEnabled: z.boolean().optional(),
        workSeconds: z.number().int().optional(),
        restSeconds: z.number().int().optional(),
        frequency: z.number().int().optional(),
        soundAfterWork: z.boolean().optional(),
        soundAfterRest: z.boolean().optional(),
        soundAfterFinish: z.boolean().optional(),
      })
      .optional(),
  })
  .optional()

export const sync = {
  sync: z.object({
    deviceId: z.string(),
    dailyActivity: dailyActivitySchema,
    intervals: intervalsSchema,
    settings: settingsSchema,
  }),

  syncMigrate: z.object({
    deviceId: z.string(),
    dailyActivity: dailyActivitySchema,
    intervals: intervalsSchema,
    settings: settingsSchema,
    trackedSites: z
      .array(
        z.object({
          domain: domainSchema,
          faviconUrl: z.string().optional(),
          totalSeconds: z.number().int().optional(),
          totalVisits: z.number().int().optional(),
          firstSeen: z.string().transform((val) => new Date(val)),
          lastSeen: z.string().transform((val) => new Date(val)),
        })
      )
      .optional(),
  }),
};

export const settings = {
  preferences: z.object({
    nightMode: z.boolean().optional(),
    viewTimeInBadge: z.boolean().optional(),
    inactivityIntervalS: z.number().int().optional(),
    dailyNotificationEnabled: z.boolean().optional(),
    dailyNotificationTimeMs: z.number().int().optional(),
    allowBlockDeferral: z.boolean().optional(),
    showChangelog: z.boolean().optional(),
    installDate: z.string().optional().transform((val) => (val ? new Date(val) : undefined)),
    timezone: z.string().optional(),
  }),

  blocked: z.object({
    domains: z.array(domainSchema),
  }),

  limits: z.object({
    restrictions: z.array(
      z.object({
        domain: domainSchema,
        limitSeconds: z.number().int(),
      })
    ),
  }),

  notifications: z.object({
    notifications: z.array(
      z.object({
        domain: domainSchema,
        thresholdSeconds: z.number().int(),
        customMessage: z.string().optional(),
      })
    ),
    globalMessage: z.string().optional(),
  }),

  deferrals: z.object({
    deferrals: z.array(
      z.object({
        domain: domainSchema,
        deferredUntil: z.string().transform((val) => new Date(val)),
      })
    ),
  }),

  pomodoro: z.object({
    isEnabled: z.boolean().optional(),
    workSeconds: z.number().int().optional(),
    restSeconds: z.number().int().optional(),
    frequency: z.number().int().optional(),
    soundAfterWork: z.boolean().optional(),
    soundAfterRest: z.boolean().optional(),
    soundAfterFinish: z.boolean().optional(),
  }),
};

export const stats = {
  summary: z.object({
    from: z.string().transform((val) => new Date(val)),
    to: z.string().transform((val) => new Date(val)),
  }),

  heatmap: z.object({
    from: z.string().transform((val) => new Date(val)),
    to: z.string().transform((val) => new Date(val)),
  }),

  sites: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    sort: z.enum(['time', 'visits', 'domain']).default('time'),
    q: z.string().optional(),
  }),

  domain: z.object({
    domain: domainSchema,
    from: z.string().transform((val) => new Date(val)),
    to: z.string().transform((val) => new Date(val)),
  }),

  compare: z.object({
    from: z.string().transform((val) => new Date(val)),
    to: z.string().transform((val) => new Date(val)),
    prevFrom: z.string().transform((val) => new Date(val)),
    prevTo: z.string().transform((val) => new Date(val)),
  }),

  export: z.object({
    from: z.string().transform((val) => new Date(val)),
    to: z.string().transform((val) => new Date(val)),
    format: z.enum(['csv', 'json']),
  }),
};

export const categories = {
  put: z.object({
    category: z.string(),
  }),

  list: z.object({}),
};

export const pomodoro = {
  sessions: {
    post: z.object({
      startedAt: z.string().transform((val) => new Date(val)),
      cyclesTarget: z.number().int().min(1).default(4),
      workSeconds: z.number().int().min(1).default(1500),
      restSeconds: z.number().int().min(1).default(300),
    }),

    patch: z.object({
      endedAt: z.string().transform((val) => new Date(val)).optional(),
      cyclesCompleted: z.number().int().min(0).optional(),
      status: z.enum(['completed', 'cancelled']).optional(),
    }),
  },
};

export const account = {
  profile: z.object({
    fullName: z.string().optional(),
    avatarUrl: z.string().url().optional(),
    timezone: z.string().optional(),
  }),

  password: z.object({
    currentPassword: z.string(),
    newPassword: z.string().min(8),
  }),

  delete: z.object({
    password: z.string(),
  }),
};

export const validators = {
  auth,
  sync,
  settings,
  stats,
  categories,
  pomodoro,
  account,
  domainSchema,
};
