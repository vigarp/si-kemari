import type { CalendarCategory } from '#shared/types/domain'
import { ensureDatabaseReady } from '../../database/bootstrap'
import { listCalendarEvents } from '../../repositories/calendar.repo'
import { getAcademicContext } from '../../repositories/context.repo'

const VALID_CATEGORIES = new Set<CalendarCategory>(['event', 'prodi', 'kampus', 'nasional'])

export default defineEventHandler(async (event) => {
  const db = await ensureDatabaseReady()
  const query = getQuery(event)
  let semesterId = typeof query.semesterId === 'string' ? query.semesterId.trim() : ''

  if (!semesterId) {
    const ctx = await getAcademicContext(db)
    semesterId = ctx.defaultSemesterId ?? ''
  }

  if (!semesterId) {
    return { success: true, data: [] }
  }

  const classId = typeof query.classId === 'string' ? query.classId.trim() || null : null
  const rawCategory = typeof query.category === 'string' ? query.category.trim() : ''
  const category = VALID_CATEGORIES.has(rawCategory as CalendarCategory)
    ? (rawCategory as CalendarCategory)
    : null

  const data = await listCalendarEvents(db, {
    semesterId,
    classId,
    category,
  })

  return { success: true, data }
})
