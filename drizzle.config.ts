import { defineConfig } from 'drizzle-kit'

const hasTurso = Boolean(process.env.TURSO_DATABASE_URL)

export default defineConfig({
  schema: './server/database/schema.ts',
  out: './server/database/migrations',
  dialect: hasTurso ? 'turso' : 'sqlite',
  dbCredentials: hasTurso
    ? {
        url: process.env.TURSO_DATABASE_URL ?? '',
        authToken: process.env.TURSO_AUTH_TOKEN,
      }
    : {
        url: 'file:./data/sikemari.db',
      },
})
