import { describe, expect, it } from 'vitest'
import {
  classSchema,
  courseSchema,
  lecturerSchema,
  scheduleImportSchema,
  semesterSchema,
} from '#shared/schemas/academic.schema'
import { agendaCreateSchema, agendaUpdateSchema } from '#shared/schemas/agenda.schema'
import {
  attendanceSyncSchema,
  studentBulkSchema,
} from '#shared/schemas/attendance.schema'
import {
  changePasswordSchema,
  loginSchema,
  saveMentariTokenSchema,
} from '#shared/schemas/auth.schema'
import { calendarEventSchema } from '#shared/schemas/calendar.schema'

describe('shared/schemas', () => {
  it('validates auth schemas', () => {
    expect(loginSchema.safeParse({ username: 'admin', password: 'secret' }).success).toBe(true)
    expect(loginSchema.safeParse({ username: '', password: '' }).success).toBe(false)
    expect(
      changePasswordSchema.safeParse({ oldPassword: 'old', newPassword: '12345' }).success,
    ).toBe(false)
    expect(saveMentariTokenSchema.safeParse({ rawInput: '1234567890' }).success).toBe(true)
  })

  it('validates academic schemas', () => {
    expect(semesterSchema.safeParse({ code: '20261', name: 'Ganjil 2026/2027' }).success).toBe(true)
    expect(semesterSchema.safeParse({ code: '261', name: 'Bad' }).success).toBe(false)
    expect(
      classSchema.safeParse({ code: '03SIFE003', name: 'Kelas E003', semesterId: 'sem-1' }).success,
    ).toBe(true)
    expect(lecturerSchema.safeParse({ name: 'Dosen A', email: '' }).success).toBe(true)
    expect(courseSchema.safeParse({ classId: 'c1', name: 'Java I', sks: 3 }).success).toBe(true)
    expect(
      scheduleImportSchema.safeParse({
        classId: 'c1',
        weeks: [
          {
            weekCode: 'I',
            label: 'Pekan 1',
            items: [{ courseId: 'cr1', mode: 'daring', meetings: [1] }],
          },
        ],
      }).success,
    ).toBe(true)
  })

  it('validates agenda, attendance, and calendar schemas', () => {
    expect(
      agendaCreateSchema.safeParse({
        classId: 'c1',
        courseNameSnapshot: 'Java I',
        weekCode: 'IV',
        title: 'Tugas Polymorphism',
        deadlineType: 'datetime',
        deadlineDate: '2026-10-02',
        deadlineTime: '23:59',
      }).success,
    ).toBe(true)
    expect(agendaUpdateSchema.safeParse({ id: 1, isCompleted: true }).success).toBe(true)

    expect(
      attendanceSyncSchema.safeParse({
        classId: 'c1',
        sessions: [
          {
            id: 's1',
            courseId: 'cr1',
            date: '2026-09-05',
            updatedAt: Date.now(),
            records: { u1: 'present' },
          },
        ],
      }).success,
    ).toBe(true)
    expect(
      studentBulkSchema.safeParse({
        classId: 'c1',
        students: [{ nim: '251011700310', fullName: 'ADAM' }],
      }).success,
    ).toBe(true)

    expect(
      calendarEventSchema.safeParse({
        semesterId: 'sem-1',
        title: 'UTS',
        category: 'kampus',
        startDate: '2026-10-19',
        color: '#2563eb',
      }).success,
    ).toBe(true)
  })
})
