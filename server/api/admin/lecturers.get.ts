import { ensureDatabaseReady } from '../../database/bootstrap'
import { listLecturers } from '../../repositories/admin.repo'
import { requireAdmin } from '../../utils/auth-guard'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  await requireAdmin(event, config.jwtSecret || undefined)
  const db = await ensureDatabaseReady()

  const data = await listLecturers(db)
  return { success: true, data }
})
