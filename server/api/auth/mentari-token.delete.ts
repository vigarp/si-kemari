import { ensureDatabaseReady } from '../../database/bootstrap'
import { clearUserMentariToken } from '../../services/auth.service'
import { requireAuth } from '../../utils/auth-guard'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const session = await requireAuth(event, config.jwtSecret || undefined)
  const db = await ensureDatabaseReady()

  await clearUserMentariToken(db, session.sub)
  return {
    success: true,
    message: 'Token Mentari berhasil dihapus dari akun.',
    data: null,
  }
})
