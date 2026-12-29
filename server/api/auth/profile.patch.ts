import { updateProfileSchema } from '#shared/schemas/auth.schema'
import { ensureDatabaseReady } from '../../database/bootstrap'
import { updateUserProfileData } from '../../services/auth.service'
import { requireAuth } from '../../utils/auth-guard'
import { parseBodyWithSchema } from '../../utils/http'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const session = await requireAuth(event, config.jwtSecret || undefined)
  const input = await parseBodyWithSchema(event, updateProfileSchema)
  const db = await ensureDatabaseReady()

  const user = await updateUserProfileData(db, session.sub, input)
  if (!user) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Pengguna tidak ditemukan.',
    })
  }

  return {
    success: true,
    message: 'Profil berhasil diperbarui.',
    data: user,
  }
})
