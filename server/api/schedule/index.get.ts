import { ensureDatabaseReady } from '../../database/bootstrap'
import { getAcademicContext } from '../../repositories/context.repo'
import { getClassSchedule } from '../../repositories/schedule.repo'

export default defineEventHandler(async (event) => {
  const db = await ensureDatabaseReady()
  const query = getQuery(event)
  let classId = typeof query.classId === 'string' ? query.classId.trim() : ''

  if (!classId) {
    const ctx = await getAcademicContext(db)
    classId = ctx.defaultClassId ?? ''
  }

  if (!classId) {
    return {
      success: true,
      data: {
        classId: null,
        courses: [],
        weeks: [],
      },
    }
  }

  const schedule = await getClassSchedule(db, classId)
  return {
    success: true,
    data: {
      classId,
      courses: schedule.courses,
      weeks: schedule.weeks,
    },
  }
})
