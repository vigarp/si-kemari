import { z } from 'zod'

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/
const hexColorRegex = /^#[0-9a-fA-F]{6}$/

export const calendarEventSchema = z.object({
  id: z.number().int().positive().optional(),
  semesterId: z.string().trim().min(1).max(64),
  classId: z.string().trim().max(64).nullable().optional(),
  title: z.string().trim().min(1, 'Judul event wajib diisi').max(200),
  category: z.enum(['event', 'prodi', 'kampus', 'nasional']).default('event'),
  startDate: z.string().regex(isoDateRegex, 'Format tanggal mulai harus YYYY-MM-DD'),
  endDate: z.string().regex(isoDateRegex, 'Format tanggal selesai harus YYYY-MM-DD').nullable().optional(),
  color: z.string().regex(hexColorRegex).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
})
