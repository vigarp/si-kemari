import { ensureDatabaseReady } from '../../database/bootstrap'
import { getPersonalAttendanceRecap } from '../../repositories/attendance.repo'
import { requireAuth } from '../../utils/auth-guard'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const session = await requireAuth(event, config.jwtSecret || undefined)
  const db = await ensureDatabaseReady()
  const query = getQuery(event)
  const semesterId = typeof query.semesterId === 'string' && query.semesterId.trim()
    ? query.semesterId.trim()
    : undefined

  const data = await getPersonalAttendanceRecap(db, session.sub, { semesterId })
  return {
    success: true,
    data,
  }
})
