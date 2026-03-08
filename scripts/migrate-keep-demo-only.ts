import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { 
  users,
  trackedSites,
  dailyActivity,
  hourlyActivity,
  activityIntervals,
  userPreferences,
  pomodoroSettings,
  notificationSettings,
  extensionMetadata,
  refreshTokens,
  focusBlocks,
  pomodoroSessions,
  userGoals,
  aiInsights,
  aiSuggestions,
  siteCategories,
  syncDevices,
  dayAnnotations,
} from '../lib/db/schema'
import { eq } from 'drizzle-orm'

const sql = postgres(process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/tracksy')
const db = drizzle(sql)

const DEMO_EMAIL = 'demo@tracksy.app'

async function migrate() {
  console.log('🚀 Starting migration: keep only demo user\n')

  // Find demo user
  const [demoUser] = await db.select().from(users).where(eq(users.email, DEMO_EMAIL)).limit(1)
  
  if (!demoUser) {
    console.error(`❌ Demo user not found: ${DEMO_EMAIL}`)
    process.exit(1)
  }

  console.log(`✅ Found demo user: ${demoUser.email} (${demoUser.id})`)

  // Delete all data for non-demo users first (due to foreign key constraints)
  const allUsers = await db.select({ id: users.id, email: users.email }).from(users)
  const nonDemoUsers = allUsers.filter(u => u.email !== DEMO_EMAIL)

  console.log(`\n📊 Found ${allUsers.length} total users, ${nonDemoUsers.length} to delete\n`)

  for (const user of nonDemoUsers) {
    console.log(`🗑️  Deleting data for: ${user.email} (${user.id})`)
    
    // Delete in order of dependencies
    await db.delete(aiSuggestions).where(eq(aiSuggestions.userId, user.id))
    await db.delete(aiInsights).where(eq(aiInsights.userId, user.id))
    await db.delete(userGoals).where(eq(userGoals.userId, user.id))
    await db.delete(pomodoroSessions).where(eq(pomodoroSessions.userId, user.id))
    await db.delete(focusBlocks).where(eq(focusBlocks.userId, user.id))
    await db.delete(dayAnnotations).where(eq(dayAnnotations.userId, user.id))
    await db.delete(activityIntervals).where(eq(activityIntervals.userId, user.id))
    await db.delete(hourlyActivity).where(eq(hourlyActivity.userId, user.id))
    await db.delete(dailyActivity).where(eq(dailyActivity.userId, user.id))
    await db.delete(siteCategories).where(eq(siteCategories.userId, user.id))
    await db.delete(trackedSites).where(eq(trackedSites.userId, user.id))
    await db.delete(syncDevices).where(eq(syncDevices.userId, user.id))
    await db.delete(refreshTokens).where(eq(refreshTokens.userId, user.id))
    await db.delete(extensionMetadata).where(eq(extensionMetadata.userId, user.id))
    await db.delete(notificationSettings).where(eq(notificationSettings.userId, user.id))
    await db.delete(pomodoroSettings).where(eq(pomodoroSettings.userId, user.id))
    await db.delete(userPreferences).where(eq(userPreferences.userId, user.id))
    await db.delete(users).where(eq(users.id, user.id))
    
    console.log(`   ✅ Deleted ${user.email}`)
  }

  // Verify demo user data
  const demoDailyActivity = await db.select().from(dailyActivity).where(eq(dailyActivity.userId, demoUser.id))
  const demoTrackedSites = await db.select().from(trackedSites).where(eq(trackedSites.userId, demoUser.id))

  console.log(`\n🎉 Migration complete!`)
  console.log(`   Demo user: ${DEMO_EMAIL}`)
  console.log(`   Daily activity records: ${demoDailyActivity.length}`)
  console.log(`   Tracked sites: ${demoTrackedSites.length}`)

  await sql.end()
}

migrate().catch(console.error)
