import { existsSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createClient, type Client } from '@libsql/client'
import { drizzle, type LibSQLDatabase } from 'drizzle-orm/libsql'
import * as schema from './schema'

export type AppDatabase = LibSQLDatabase<typeof schema>

let singletonClient: Client | null = null
let singletonDb: AppDatabase | null = null

export function createDbFromClient(client: Client): AppDatabase {
  return drizzle(client, { schema })
}

export function getLibsqlClient(options?: { url?: string; authToken?: string }): Client {
  if (singletonClient && !options?.url) {
    return singletonClient
  }

  const url = options?.url ?? process.env.TURSO_DATABASE_URL
  const authToken = options?.authToken ?? process.env.TURSO_AUTH_TOKEN

  if (url) {
    const client = createClient({
      url,
      authToken: authToken || undefined,
    })
    if (!options?.url) singletonClient = client
    return client
  }

  const dbDir = resolve(process.cwd(), 'data')
  if (!existsSync(dbDir)) {
    mkdirSync(dbDir, { recursive: true })
  }
  const localDbPath = join(dbDir, 'sikemari.db')
  const client = createClient({ url: `file:${localDbPath}` })
  singletonClient = client
  return client
}

export function getDb(options?: { url?: string; authToken?: string }): AppDatabase {
  if (singletonDb && !options?.url) {
    return singletonDb
  }

  const client = getLibsqlClient(options)
  const db = createDbFromClient(client)
  if (!options?.url) singletonDb = db
  return db
}
