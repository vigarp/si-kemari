import { ensureDatabaseReady } from '../../database/bootstrap'
import { deleteCalendarEvent } from '../../repositories/calendar.repo'
import { requireAdmin } from '../../utils/auth-guard'
import { parseNumericIdParam } from '../../utils/http'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  await requireAdmin(event, config.jwtSecret || undefined)
  const id = parseNumericIdParam(event)
  const db = await ensureDatabaseReady()

  const deleted = await deleteCalendarEvent(db, id)
  if (!deleted) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Event kalender akademik tidak ditemukan.',
    })
  }

  return {
    success: true,
    message: 'Event kalender akademik berhasil dihapus.',
    data: null,
  }
})
