import { ensureDatabaseReady } from '../../database/bootstrap'
import { getClassAttendanceData } from '../../repositories/attendance.repo'
import { getAcademicContext } from '../../repositories/context.repo'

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
      data: { courses: [], students: [], sessions: [] },
    }
  }

  const data = await getClassAttendanceData(db, classId)
  return { success: true, data }
})
