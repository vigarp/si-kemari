import { z } from 'zod'

export const attendanceStatusSchema = z.enum(['present', 'permit', 'sick', 'absent'])

export const attendanceSessionSyncItemSchema = z.object({
  id: z.string().trim().min(1).max(128),
  courseId: z.string().trim().min(1).max(64),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD'),
  meetingNo: z.number().int().min(1).max(30).nullable().optional(),
  note: z.string().trim().max(500).nullable().optional(),
  updatedAt: z.number().int().positive(),
  records: z.record(z.string().min(1).max(64), attendanceStatusSchema),
})

export const attendanceSyncSchema = z.object({
  classId: z.string().trim().min(1).max(64),
  sessions: z.array(attendanceSessionSyncItemSchema).max(200),
})

export const studentCreateSchema = z.object({
  classId: z.string().trim().min(1).max(64),
  nim: z.string().trim().min(4).max(32),
  fullName: z.string().trim().min(2).max(160),
  phone: z.string().trim().max(25).nullable().optional(),
  memberRole: z.enum(['pengurus', 'student']).optional().default('student'),
  isGuest: z.boolean().optional().default(false),
  guestCourseIds: z.array(z.string().trim().min(1).max(64)).optional().default([]),
})

export const studentBulkSchema = z.object({
  classId: z.string().trim().min(1).max(64),
  students: z
    .array(studentCreateSchema.omit({ classId: true }))
    .min(1)
    .max(500),
})
