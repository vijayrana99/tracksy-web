import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import bcrypt from 'bcryptjs'
import {
  users,
  trackedSites,
  dailyActivity,
  hourlyActivity,
  activityIntervals,
  userPreferences,
  pomodoroSettings,
  siteCategories,
  syncDevices,
} from '../lib/db/schema'

const sql = postgres(process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/tracksy')
const db = drizzle(sql)

const SAMPLE_USERS = [
  {
    email: 'demo@tracksy.app',
    password: 'demo123',
    fullName: 'Demo User',
    timezone: 'Asia/Kolkata',
  },
  {
    email: 'john@example.com',
    password: 'john123',
    fullName: 'John Doe',
    timezone: 'America/New_York',
  },
  {
    email: 'jane@example.com',
    password: 'jane123',
    fullName: 'Jane Smith',
    timezone: 'Europe/London',
  },
]

const SAMPLE_SITES = [
  { domain: 'github.com', faviconUrl: 'https://github.com/favicon.ico', category: 'work' },
  { domain: 'youtube.com', faviconUrl: 'https://www.youtube.com/favicon.ico', category: 'entertainment' },
  { domain: 'twitter.com', faviconUrl: 'https://twitter.com/favicon.ico', category: 'social' },
  { domain: 'stackoverflow.com', faviconUrl: 'https://stackoverflow.com/favicon.ico', category: 'work' },
  { domain: 'reddit.com', faviconUrl: 'https://www.reddit.com/favicon.ico', category: 'entertainment' },
  { domain: 'linkedin.com', faviconUrl: 'https://www.linkedin.com/favicon.ico', category: 'work' },
  { domain: 'gmail.com', faviconUrl: 'https://mail.google.com/favicon.ico', category: 'communication' },
  { domain: 'chat.openai.com', faviconUrl: 'https://chat.openai.com/favicon.ico', category: 'work' },
  { domain: 'netflix.com', faviconUrl: 'https://www.netflix.com/favicon.ico', category: 'entertainment' },
  { domain: 'medium.com', faviconUrl: 'https://medium.com/favicon.ico', category: 'news' },
]

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

async function seedUser(userData: typeof SAMPLE_USERS[0]) {
  const userId = crypto.randomUUID()
  const passwordHash = await bcrypt.hash(userData.password, 10)
  
  await db.insert(users).values({
    id: userId,
    email: userData.email,
    passwordHash,
    fullName: userData.fullName,
    timezone: userData.timezone,
    createdAt: new Date(),
    updatedAt: new Date(),
  })

  console.log(`✓ Created user: ${userData.email}`)

  await db.insert(userPreferences).values({
    userId,
    nightMode: true,
    viewTimeInBadge: true,
    inactivityIntervalS: 300,
    dailyNotificationEnabled: false,
    dailyNotificationTimeMs: 64800000,
    allowBlockDeferral: true,
    showChangelog: true,
    installDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
    timezone: userData.timezone,
    updatedAt: new Date(),
  })

  await db.insert(pomodoroSettings).values({
    userId,
    isEnabled: true,
    workSeconds: 1500,
    restSeconds: 300,
    frequency: 4,
    soundAfterWork: true,
    soundAfterRest: true,
    soundAfterFinish: true,
    updatedAt: new Date(),
  })

  await db.insert(syncDevices).values({
    userId,
    deviceId: crypto.randomUUID(),
    deviceName: 'Chrome - Main',
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36',
    lastSeen: new Date(),
    createdAt: new Date(),
  })

  const daysOfData = 14
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  for (let dayOffset = 0; dayOffset < daysOfData; dayOffset++) {
    const date = new Date(today)
    date.setDate(date.getDate() - dayOffset)
    
    const sitesForDay = SAMPLE_SITES.slice(0, randomInt(5, SAMPLE_SITES.length))
    
    for (const site of sitesForDay) {
      const daySeconds = randomInt(300, 7200)
      const visitCount = randomInt(2, 20)
      
      await db.insert(dailyActivity).values({
        userId,
        domain: site.domain,
        date,
        timeSeconds: daySeconds,
        visitCount,
        createdAt: new Date(),
        updatedAt: new Date(),
      }).onConflictDoUpdate({
        target: [dailyActivity.userId, dailyActivity.domain, dailyActivity.date],
        set: {
          timeSeconds: daySeconds,
          visitCount,
          updatedAt: new Date(),
        },
      })

      for (let hour = 9; hour <= 22; hour++) {
        if (Math.random() > 0.4) {
          const hourDate = new Date(date)
          hourDate.setHours(hour, 0, 0, 0)
          const hourSeconds = randomInt(60, 1800)
          
          await db.insert(hourlyActivity).values({
            userId,
            domain: site.domain,
            date: hourDate,
            hour,
            timeSeconds: hourSeconds,
            sessionCount: randomInt(1, 5),
            createdAt: new Date(),
            updatedAt: new Date(),
          }).onConflictDoUpdate({
            target: [hourlyActivity.userId, hourlyActivity.domain, hourlyActivity.date, hourlyActivity.hour],
            set: {
              timeSeconds: hourSeconds,
              sessionCount: randomInt(1, 5),
              updatedAt: new Date(),
            },
          })
        }
      }

      const numIntervals = randomInt(3, 8)
      for (let i = 0; i < numIntervals; i++) {
        const intervalStart = new Date(date)
        intervalStart.setHours(randomInt(9, 22), randomInt(0, 59), 0, 0)
        const intervalEnd = new Date(intervalStart.getTime() + randomInt(5, 60) * 60 * 1000)
        
        await db.insert(activityIntervals).values({
          userId,
          domain: site.domain,
          date,
          startedAt: intervalStart,
          endedAt: intervalEnd,
          createdAt: new Date(),
        })
      }

      await db.insert(trackedSites).values({
        userId,
        domain: site.domain,
        faviconUrl: site.faviconUrl,
        totalSeconds: daySeconds,
        totalVisits: visitCount,
        firstSeen: date,
        lastSeen: date,
        createdAt: new Date(),
        updatedAt: new Date(),
      }).onConflictDoUpdate({
        target: [trackedSites.userId, trackedSites.domain],
        set: {
          totalSeconds: daySeconds,
          totalVisits: visitCount,
          lastSeen: date,
          updatedAt: new Date(),
        },
      })

      await db.insert(siteCategories).values({
        userId,
        domain: site.domain,
        category: site.category,
        createdAt: new Date(),
        updatedAt: new Date(),
      }).onConflictDoUpdate({
        target: [siteCategories.userId, siteCategories.domain],
        set: {
          category: site.category,
          updatedAt: new Date(),
        },
      })
    }
  }

  console.log(`✓ Added ${daysOfData} days of data for ${userData.email}`)
}

async function main() {
  console.log('🌱 Seeding database...\n')

  for (const user of SAMPLE_USERS) {
    await seedUser(user)
  }

  console.log('\n✅ Seeding complete!')
  console.log('\nTest accounts:')
  for (const user of SAMPLE_USERS) {
    console.log(`  ${user.email} / ${user.password}`)
  }

  await sql.end()
}

main().catch((err) => {
  console.error('Seeding failed:', err)
  process.exit(1)
})
