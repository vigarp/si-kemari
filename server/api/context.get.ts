import { ensureDatabaseReady } from '../database/bootstrap'
import { getAcademicContext } from '../repositories/context.repo'

export default defineEventHandler(async () => {
  const db = await ensureDatabaseReady()
  const context = await getAcademicContext(db)
  return {
    success: true,
    data: context,
  }
})
