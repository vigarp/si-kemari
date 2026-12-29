import { calendarEventSchema } from '#shared/schemas/calendar.schema'
import { ensureDatabaseReady } from '../../database/bootstrap'
import { updateCalendarEvent } from '../../repositories/calendar.repo'
import { requireAdmin } from '../../utils/auth-guard'
import { parseBodyWithSchema, parseNumericIdParam } from '../../utils/http'

const calendarUpdateSchema = calendarEventSchema.omit({ id: true })

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  await requireAdmin(event, config.jwtSecret || undefined)
  const id = parseNumericIdParam(event)
  const input = await parseBodyWithSchema(event, calendarUpdateSchema)
  const db = await ensureDatabaseReady()

  const updated = await updateCalendarEvent(db, id, input)
  if (!updated) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Event kalender akademik tidak ditemukan.',
    })
  }

  return {
    success: true,
    message: 'Event kalender akademik berhasil diperbarui.',
    data: updated,
  }
})
