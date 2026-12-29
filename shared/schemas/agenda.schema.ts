import { z } from 'zod'

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/
const timeRegex = /^\d{2}:\d{2}$/

export const agendaCreateSchema = z.object({
  classId: z.string().trim().min(1).max(64),
  courseId: z.string().trim().max(64).nullable().optional(),
  courseNameSnapshot: z.string().trim().min(1, 'Mata kuliah wajib diisi').max(160),
  weekCode: z.string().trim().min(1, 'Target pekan wajib diisi').max(16),
  meetingNo: z.number().int().min(1).max(30).nullable().optional(),
  title: z.string().trim().min(1, 'Judul agenda wajib diisi').max(200),
  description: z.string().trim().max(2000).nullable().optional(),
  deadlineType: z.enum(['week_only', 'date_only', 'datetime']).default('week_only'),
  deadlineDate: z.string().regex(isoDateRegex, 'Format tanggal harus YYYY-MM-DD').nullable().optional(),
  deadlineTime: z.string().regex(timeRegex, 'Format jam harus HH:mm').nullable().optional(),
})

export const agendaUpdateSchema = agendaCreateSchema.partial().extend({
  id: z.number().int().positive(),
  isCompleted: z.boolean().optional(),
})
