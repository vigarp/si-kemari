import { semesterSchema } from '#shared/schemas/academic.schema'
import { ensureDatabaseReady } from '../../database/bootstrap'
import { upsertSemester } from '../../repositories/admin.repo'
import { requireAdmin } from '../../utils/auth-guard'
import { parseBodyWithSchema } from '../../utils/http'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  await requireAdmin(event, config.jwtSecret || undefined)
  const input = await parseBodyWithSchema(event, semesterSchema)
  const db = await ensureDatabaseReady()

  const data = await upsertSemester(db, input)
  return { success: true, message: 'Semester berhasil disimpan.', data }
})
