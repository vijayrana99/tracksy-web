import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { config } from '@/lib/config'
import * as schema from './schema'

const sql = postgres(config.db.url, {
  max: config.db.poolMax,
  connect_timeout: config.db.connectTimeout,
  prepare: false, // required for PgBouncer compatibility
})

export const db = drizzle(sql, { schema })
