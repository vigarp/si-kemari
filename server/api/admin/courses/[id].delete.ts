import { ensureDatabaseReady } from '../../../database/bootstrap'
import { deleteCourse } from '../../../repositories/admin.repo'
import { requireAdmin } from '../../../utils/auth-guard'
import { parseStringIdParam } from '../../../utils/http'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  await requireAdmin(event, config.jwtSecret || undefined)
  const id = parseStringIdParam(event)
  const db = await ensureDatabaseReady()

  const ok = await deleteCourse(db, id)
  if (!ok) {
    throw createError({ statusCode: 404, statusMessage: 'Mata kuliah tidak ditemukan.' })
  }
  return { success: true, message: 'Mata kuliah berhasil dihapus.', data: null }
})
