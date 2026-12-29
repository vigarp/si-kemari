import { courseSchema } from '#shared/schemas/academic.schema'
import { ensureDatabaseReady } from '../../database/bootstrap'
import { upsertCourse } from '../../repositories/admin.repo'
import { requireAdmin } from '../../utils/auth-guard'
import { parseBodyWithSchema } from '../../utils/http'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  await requireAdmin(event, config.jwtSecret || undefined)
  const input = await parseBodyWithSchema(event, courseSchema)
  const db = await ensureDatabaseReady()

  const data = await upsertCourse(db, input)
  return { success: true, message: 'Mata kuliah berhasil disimpan.', data }
})
