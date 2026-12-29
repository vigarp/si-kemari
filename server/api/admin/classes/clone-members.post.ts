import { z } from 'zod'
import { ensureDatabaseReady } from '../../../database/bootstrap'
import { cloneClassMembers } from '../../../repositories/admin.repo'
import { requireAdmin } from '../../../utils/auth-guard'
import { parseBodyWithSchema } from '../../../utils/http'

const cloneSchema = z.object({
  sourceClassId: z.string().trim().min(1).max(64),
  targetClassId: z.string().trim().min(1).max(64),
})

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  await requireAdmin(event, config.jwtSecret || undefined)
  const input = await parseBodyWithSchema(event, cloneSchema)
  const db = await ensureDatabaseReady()

  const count = await cloneClassMembers(db, input.sourceClassId, input.targetClassId)
  return {
    success: true,
    message: `${count} mahasiswa berhasil disalin ke kelas tujuan.`,
    data: { count },
  }
})
