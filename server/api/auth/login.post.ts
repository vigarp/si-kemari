import { loginSchema } from '#shared/schemas/auth.schema'
import { ensureDatabaseReady } from '../../database/bootstrap'
import { authenticateUser } from '../../services/auth.service'
import { setSessionCookie } from '../../utils/auth-guard'
import { getClientIp, parseBodyWithSchema } from '../../utils/http'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const input = await parseBodyWithSchema(event, loginSchema)
  const db = await ensureDatabaseReady()

  const result = await authenticateUser(db, input, {
    jwtSecret: config.jwtSecret || undefined,
    turnstileSecretKey: config.turnstileSecretKey || undefined,
    clientIp: getClientIp(event),
  })

  if (!result.ok) {
    throw createError({
      statusCode: result.statusCode,
      statusMessage: result.message,
    })
  }

  setSessionCookie(event, result.token)

  return {
    success: true,
    message: 'Login berhasil.',
    data: {
      user: result.user,
      memberships: result.memberships,
    },
  }
})
