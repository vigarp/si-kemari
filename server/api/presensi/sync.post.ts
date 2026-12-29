import { attendanceSyncSchema } from '#shared/schemas/attendance.schema'
import { ensureDatabaseReady } from '../../database/bootstrap'
import { syncAttendanceSessions } from '../../repositories/attendance.repo'
import { requireAdmin } from '../../utils/auth-guard'
import { parseBodyWithSchema } from '../../utils/http'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const session = await requireAdmin(event, config.jwtSecret || undefined)
  const input = await parseBodyWithSchema(event, attendanceSyncSchema)
  const db = await ensureDatabaseReady()

  const sessions = await syncAttendanceSessions(db, input.classId, input.sessions, session.sub)
  return {
    success: true,
    message: 'Sinkronisasi presensi berhasil.',
    data: { sessions },
  }
})
