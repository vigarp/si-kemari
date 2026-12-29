import { ensureDatabaseReady } from '../../database/bootstrap'
import { deleteAgenda } from '../../repositories/agenda.repo'
import { requireAdmin } from '../../utils/auth-guard'
import { parseNumericIdParam } from '../../utils/http'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  await requireAdmin(event, config.jwtSecret || undefined)
  const id = parseNumericIdParam(event)
  const db = await ensureDatabaseReady()

  const deleted = await deleteAgenda(db, id)
  if (!deleted) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Agenda tidak ditemukan.',
    })
  }

  return {
    success: true,
    message: 'Agenda berhasil dihapus.',
    data: null,
  }
})
