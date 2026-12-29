import { ensureDatabaseReady } from '../../database/bootstrap'
import { getUserMentariToken } from '../../services/auth.service'
import { requireAuth } from '../../utils/auth-guard'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const session = await requireAuth(event, config.jwtSecret || undefined)
  const db = await ensureDatabaseReady()

  const data = await getUserMentariToken(db, session.sub, config.encryptionKey || undefined)
  return {
    success: true,
    data,
  }
})
