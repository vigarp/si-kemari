import { lecturerSchema } from '#shared/schemas/academic.schema'
import { ensureDatabaseReady } from '../../database/bootstrap'
import { upsertLecturer } from '../../repositories/admin.repo'
import { requireAdmin } from '../../utils/auth-guard'
import { parseBodyWithSchema } from '../../utils/http'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  await requireAdmin(event, config.jwtSecret || undefined)
  const input = await parseBodyWithSchema(event, lecturerSchema)
  const db = await ensureDatabaseReady()

  const data = await upsertLecturer(db, input)
  return { success: true, message: 'Data dosen berhasil disimpan.', data }
})
