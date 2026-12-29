import { agendaUpdateSchema } from '#shared/schemas/agenda.schema'
import { ensureDatabaseReady } from '../../database/bootstrap'
import { updateAgenda } from '../../repositories/agenda.repo'
import { requireAdmin } from '../../utils/auth-guard'
import { parseBodyWithSchema, parseNumericIdParam } from '../../utils/http'

const agendaPatchSchema = agendaUpdateSchema.omit({ id: true })

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  await requireAdmin(event, config.jwtSecret || undefined)
  const id = parseNumericIdParam(event)
  const patch = await parseBodyWithSchema(event, agendaPatchSchema)
  const db = await ensureDatabaseReady()

  const updated = await updateAgenda(db, id, patch)
  if (!updated) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Agenda tidak ditemukan.',
    })
  }

  return {
    success: true,
    message: 'Agenda berhasil diperbarui.',
    data: updated,
  }
})
