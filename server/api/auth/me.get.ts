import { ensureDatabaseReady } from '../../database/bootstrap'
import { getUserSessionData } from '../../services/auth.service'
import { clearSessionCookie, requireAuth } from '../../utils/auth-guard'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const session = await requireAuth(event, config.jwtSecret || undefined)
  const db = await ensureDatabaseReady()

  const data = await getUserSessionData(db, session.sub)
  if (!data) {
    clearSessionCookie(event)
    throw createError({
      statusCode: 401,
      statusMessage: 'Sesi pengguna tidak ditemukan.',
    })
  }

  return {
    success: true,
    data,
  }
})
