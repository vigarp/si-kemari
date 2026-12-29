import { agendaCreateSchema } from '#shared/schemas/agenda.schema'
import { ensureDatabaseReady } from '../../database/bootstrap'
import { createAgenda } from '../../repositories/agenda.repo'
import { requireAdmin } from '../../utils/auth-guard'
import { parseBodyWithSchema } from '../../utils/http'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const session = await requireAdmin(event, config.jwtSecret || undefined)
  const input = await parseBodyWithSchema(event, agendaCreateSchema)
  const db = await ensureDatabaseReady()

  const created = await createAgenda(db, input, session.sub)
  setResponseStatus(event, 201)

  return {
    success: true,
    message: 'Agenda berhasil ditambahkan.',
    data: created,
  }
})
