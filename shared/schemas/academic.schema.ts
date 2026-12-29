import { z } from 'zod'

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/

export const semesterSchema = z.object({
  id: z.string().trim().min(1).max(64).optional(),
  code: z.string().trim().regex(/^\d{5}$/, 'Kode semester harus 5 digit (contoh: 20261)'),
  name: z.string().trim().min(3).max(100),
  startDate: z.string().regex(isoDateRegex).nullable().optional(),
  endDate: z.string().regex(isoDateRegex).nullable().optional(),
  isActive: z.boolean().optional().default(false),
})

export const classSchema = z.object({
  id: z.string().trim().min(1).max(64).optional(),
  code: z.string().trim().min(3).max(32),
  name: z.string().trim().min(2).max(100),
  programStudy: z.string().trim().min(2).max(100).default('Sistem Informasi'),
  semesterId: z.string().trim().min(1).max(64),
  isDefault: z.boolean().optional().default(false),
})

export const lecturerSchema = z.object({
  id: z.string().trim().min(1).max(64).optional(),
  name: z.string().trim().min(2).max(160),
  phone: z.string().trim().max(25).nullable().optional(),
  email: z.string().trim().email('Email tidak valid').nullable().optional().or(z.literal('')),
  note: z.string().trim().max(500).nullable().optional(),
})

export const courseSchema = z.object({
  id: z.string().trim().min(1).max(64).optional(),
  classId: z.string().trim().min(1).max(64),
  code: z.string().trim().max(32).nullable().optional(),
  name: z.string().trim().min(2).max(160),
  sks: z.number().int().min(1).max(6).default(2),
  groupNo: z.number().int().min(1).max(10).nullable().optional(),
  timeSlot: z.string().trim().max(64).nullable().optional(),
  room: z.string().trim().max(64).nullable().optional(),
  lecturerId: z.string().trim().max(64).nullable().optional(),
  sortOrder: z.number().int().min(0).max(1000).optional().default(0),
})

export const scheduleItemInputSchema = z.object({
  courseId: z.string().trim().min(1).max(64),
  mode: z.enum(['daring', 'luring']),
  meetings: z.array(z.number().int().min(1).max(30)).min(1),
  timeOverride: z.string().trim().max(64).nullable().optional(),
})

export const scheduleWeekSchema = z.object({
  id: z.string().trim().min(1).max(64).optional(),
  classId: z.string().trim().min(1).max(64),
  weekCode: z.string().trim().min(1).max(16),
  label: z.string().trim().min(1).max(64),
  daringStartDate: z.string().regex(isoDateRegex).nullable().optional(),
  daringEndDate: z.string().regex(isoDateRegex).nullable().optional(),
  luringDate: z.string().regex(isoDateRegex).nullable().optional(),
  items: z.array(scheduleItemInputSchema).optional().default([]),
})

export const scheduleImportSchema = z.object({
  classId: z.string().trim().min(1).max(64),
  weeks: z.array(scheduleWeekSchema.omit({ classId: true })).min(1),
})
