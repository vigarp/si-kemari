import { calendarEventSchema } from '#shared/schemas/calendar.schema'
import { ensureDatabaseReady } from '../../database/bootstrap'
import { createCalendarEvent } from '../../repositories/calendar.repo'
import { requireAdmin } from '../../utils/auth-guard'
import { parseBodyWithSchema } from '../../utils/http'

const calendarCreateSchema = calendarEventSchema.omit({ id: true })

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  await requireAdmin(event, config.jwtSecret || undefined)
  const input = await parseBodyWithSchema(event, calendarCreateSchema)
  const db = await ensureDatabaseReady()

  const created = await createCalendarEvent(db, input)
  setResponseStatus(event, 201)

  return {
    success: true,
    message: 'Event kalender akademik berhasil ditambahkan.',
    data: created,
  }
})
