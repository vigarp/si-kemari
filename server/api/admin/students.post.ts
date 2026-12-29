import { studentBulkSchema, studentCreateSchema } from '#shared/schemas/attendance.schema'
import { ensureDatabaseReady } from '../../database/bootstrap'
import { bulkUpsertClassStudents, upsertClassStudent } from '../../repositories/admin.repo'
import { requireAdmin } from '../../utils/auth-guard'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  await requireAdmin(event, config.jwtSecret || undefined)
  const rawBody = (await readBody(event)) as Record<string, unknown> | null
  const db = await ensureDatabaseReady()

  if (rawBody && Array.isArray(rawBody.students)) {
    const parsed = studentBulkSchema.safeParse(rawBody)
    if (!parsed.success) {
      throw createError({
        statusCode: 400,
        statusMessage: parsed.error.issues[0]?.message ?? 'Data mahasiswa massal tidak valid.',
      })
    }
    const count = await bulkUpsertClassStudents(db, parsed.data.classId, parsed.data.students)
    return {
      success: true,
      message: `${count} mahasiswa berhasil diproses.`,
      data: { count },
    }
  }

  const parsed = studentCreateSchema.safeParse(rawBody ?? {})
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message ?? 'Data mahasiswa tidak valid.',
    })
  }
  const result = await upsertClassStudent(db, parsed.data)
  return {
    success: true,
    message: 'Mahasiswa berhasil disimpan ke kelas.',
    data: result,
  }
})
