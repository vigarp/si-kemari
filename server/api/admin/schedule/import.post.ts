import { scheduleImportSchema } from '#shared/schemas/academic.schema'
import { ensureDatabaseReady } from '../../../database/bootstrap'
import { importScheduleWeeks } from '../../../repositories/schedule.repo'
import { requireAdmin } from '../../../utils/auth-guard'
import { parseBodyWithSchema } from '../../../utils/http'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  await requireAdmin(event, config.jwtSecret || undefined)
  const input = await parseBodyWithSchema(event, scheduleImportSchema)
  const db = await ensureDatabaseReady()

  const count = await importScheduleWeeks(db, input.classId, input.weeks)
  return {
    success: true,
    message: `${count} pekan jadwal berhasil diimpor.`,
    data: { count },
  }
})
