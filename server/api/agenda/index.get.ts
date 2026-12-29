import { ensureDatabaseReady } from '../../database/bootstrap'
import { listAgendas } from '../../repositories/agenda.repo'
import { getAcademicContext } from '../../repositories/context.repo'

export default defineEventHandler(async (event) => {
  const db = await ensureDatabaseReady()
  const query = getQuery(event)
  let classId = typeof query.classId === 'string' ? query.classId.trim() : ''

  if (!classId) {
    const ctx = await getAcademicContext(db)
    classId = ctx.defaultClassId ?? ''
  }

  if (!classId) {
    return { success: true, data: [] }
  }

  const showAll = query.all === 'true'
  const fromWeek = !showAll && typeof query.fromWeek === 'string' ? query.fromWeek.trim() : null
  const exactWeek = typeof query.exactWeek === 'string' ? query.exactWeek.trim() : null

  const data = await listAgendas(db, {
    classId,
    fromWeek,
    exactWeek,
  })

  return { success: true, data }
})
