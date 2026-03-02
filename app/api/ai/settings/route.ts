import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db/client'
import { userPreferences } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { requireAuth } from '@/lib/auth/middleware'
import { config } from '@/lib/config'

export async function GET(req: NextRequest) {
    try {
        const { userId } = await requireAuth(req.headers)

        const [prefs] = await db.select({
            aiSuggestionsEnabled: userPreferences.aiSuggestionsEnabled,
            suggestionAggressiveness: userPreferences.suggestionAggressiveness,
            maxNudgesPerDay: userPreferences.maxNudgesPerDay,
            quietHoursStart: userPreferences.quietHoursStart,
            quietHoursEnd: userPreferences.quietHoursEnd,
            preferredChannel: userPreferences.preferredChannel,
            wellbeingEnabled: userPreferences.wellbeingEnabled,
            shareAnonymisedData: userPreferences.shareAnonymisedData,
            goalsDashboardVisible: userPreferences.goalsDashboardVisible,
        })
            .from(userPreferences)
            .where(eq(userPreferences.userId, userId))

        return NextResponse.json(prefs || {})
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: err.status || 500 })
    }
}
