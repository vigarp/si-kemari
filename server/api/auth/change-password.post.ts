import { changePasswordSchema } from '#shared/schemas/auth.schema'
import { ensureDatabaseReady } from '../../database/bootstrap'
import { changeUserPassword } from '../../services/auth.service'
import { requireAuth } from '../../utils/auth-guard'
import { parseBodyWithSchema } from '../../utils/http'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const session = await requireAuth(event, config.jwtSecret || undefined)
  const input = await parseBodyWithSchema(event, changePasswordSchema)
  const db = await ensureDatabaseReady()

  const result = await changeUserPassword(db, session.sub, input.oldPassword, input.newPassword)
  if (!result.ok) {
    throw createError({
      statusCode: result.statusCode,
      statusMessage: result.message,
    })
  }

  return {
    success: true,
    message: 'Kata sandi berhasil diperbarui.',
    data: null,
  }
})
