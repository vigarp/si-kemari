import { saveMentariTokenSchema } from '#shared/schemas/auth.schema'
import { ensureDatabaseReady } from '../../database/bootstrap'
import { saveUserMentariToken } from '../../services/auth.service'
import { requireAuth } from '../../utils/auth-guard'
import { parseBodyWithSchema } from '../../utils/http'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const session = await requireAuth(event, config.jwtSecret || undefined)
  const input = await parseBodyWithSchema(event, saveMentariTokenSchema)
  const db = await ensureDatabaseReady()

  const result = await saveUserMentariToken(
    db,
    session.sub,
    input.rawInput,
    config.encryptionKey || undefined,
  )
  if (!result.ok) {
    throw createError({
      statusCode: result.statusCode,
      statusMessage: result.message,
    })
  }

  return {
    success: true,
    message: 'Token Mentari berhasil disimpan dengan aman.',
    data: {
      nim: result.nim,
      fullName: result.fullName,
      exp: result.exp,
      updatedAt: result.updatedAt,
    },
  }
})
