import { ensureDatabaseReady } from '../../../database/bootstrap'
import { deleteLecturer } from '../../../repositories/admin.repo'
import { requireAdmin } from '../../../utils/auth-guard'
import { parseStringIdParam } from '../../../utils/http'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  await requireAdmin(event, config.jwtSecret || undefined)
  const id = parseStringIdParam(event)
  const db = await ensureDatabaseReady()

  const ok = await deleteLecturer(db, id)
  if (!ok) {
    throw createError({ statusCode: 404, statusMessage: 'Dosen tidak ditemukan.' })
  }
  return { success: true, message: 'Data dosen berhasil dihapus.', data: null }
})
