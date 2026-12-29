import { ensureDatabaseReady } from '../../../database/bootstrap'
import { removeClassMember } from '../../../repositories/admin.repo'
import { requireAdmin } from '../../../utils/auth-guard'
import { parseStringIdParam } from '../../../utils/http'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  await requireAdmin(event, config.jwtSecret || undefined)
  const userId = parseStringIdParam(event)
  const query = getQuery(event)
  const classId = typeof query.classId === 'string' ? query.classId.trim() : ''

  if (!classId) {
    throw createError({ statusCode: 400, statusMessage: 'Parameter classId wajib diisi.' })
  }

  const db = await ensureDatabaseReady()
  const ok = await removeClassMember(db, classId, userId)
  if (!ok) {
    throw createError({ statusCode: 404, statusMessage: 'Anggota kelas tidak ditemukan.' })
  }
  return { success: true, message: 'Mahasiswa berhasil dihapus dari kelas.', data: null }
})
