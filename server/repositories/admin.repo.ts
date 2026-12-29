import { and, asc, eq, ne } from 'drizzle-orm'
import type {
  ClassGroup,
  Course,
  Lecturer,
  MemberRole,
  Semester,
} from '#shared/types/domain'
import { normalizeWhatsAppNumber } from '#shared/utils/phone'
import type { AppDatabase } from '../database/client'
import {
  classMembers,
  classes,
  courses,
  lecturers,
  semesters,
  users,
} from '../database/schema'
import { hashPassword } from '../utils/password'
import { findUserByLogin } from './user.repo'

function trimDashes(value: string): string {
  let start = 0
  let end = value.length
  while (start < end && value[start] === '-') start += 1
  while (end > start && value[end - 1] === '-') end -= 1
  return value.slice(start, end)
}

function buildSlugId(prefix: string, raw: string): string {
  const slug = trimDashes(raw.toLowerCase().replace(/[^a-z0-9]+/g, '-')).slice(0, 40)
  return `${prefix}-${slug || Date.now().toString(36)}`
}

export interface UpsertSemesterInput {
  id?: string
  code: string
  name: string
  startDate?: string | null
  endDate?: string | null
  isActive?: boolean
}

export async function upsertSemester(
  db: AppDatabase,
  input: UpsertSemesterInput,
): Promise<Semester> {
  const id = input.id ?? `sem-${input.code}`
  const isActive = Boolean(input.isActive)

  if (isActive) {
    await db.update(semesters).set({ isActive: false }).where(ne(semesters.id, id))
  }

  const rows = await db
    .insert(semesters)
    .values({
      id,
      code: input.code,
      name: input.name,
      startDate: input.startDate ?? null,
      endDate: input.endDate ?? null,
      isActive,
    })
    .onConflictDoUpdate({
      target: semesters.id,
      set: {
        code: input.code,
        name: input.name,
        startDate: input.startDate ?? null,
        endDate: input.endDate ?? null,
        isActive,
      },
    })
    .returning()

  return rows[0]!
}

export async function deleteSemester(db: AppDatabase, id: string): Promise<boolean> {
  const deleted = await db
    .delete(semesters)
    .where(eq(semesters.id, id))
    .returning({ id: semesters.id })
  return deleted.length > 0
}

export interface UpsertClassInput {
  id?: string
  code: string
  name: string
  programStudy: string
  semesterId: string
  isDefault?: boolean
}

export async function upsertClass(
  db: AppDatabase,
  input: UpsertClassInput,
): Promise<ClassGroup> {
  const id = input.id ?? buildSlugId('cls', input.code)
  const isDefault = Boolean(input.isDefault)

  if (isDefault) {
    await db
      .update(classes)
      .set({ isDefault: false })
      .where(and(eq(classes.semesterId, input.semesterId), ne(classes.id, id)))
  }

  const rows = await db
    .insert(classes)
    .values({
      id,
      code: input.code,
      name: input.name,
      programStudy: input.programStudy,
      semesterId: input.semesterId,
      isDefault,
    })
    .onConflictDoUpdate({
      target: classes.id,
      set: {
        code: input.code,
        name: input.name,
        programStudy: input.programStudy,
        semesterId: input.semesterId,
        isDefault,
      },
    })
    .returning()

  return rows[0]!
}

export async function deleteClass(db: AppDatabase, id: string): Promise<boolean> {
  const deleted = await db
    .delete(classes)
    .where(eq(classes.id, id))
    .returning({ id: classes.id })
  return deleted.length > 0
}

export async function cloneClassMembers(
  db: AppDatabase,
  sourceClassId: string,
  targetClassId: string,
): Promise<number> {
  if (sourceClassId === targetClassId) return 0

  const sourceRows = await db
    .select()
    .from(classMembers)
    .where(and(eq(classMembers.classId, sourceClassId), eq(classMembers.isGuest, false)))

  let cloned = 0
  for (const row of sourceRows) {
    const inserted = await db
      .insert(classMembers)
      .values({
        id: `mem-${targetClassId}-${row.userId}`,
        classId: targetClassId,
        userId: row.userId,
        memberRole: row.memberRole,
        isGuest: false,
        guestCourseIds: null,
      })
      .onConflictDoNothing()
      .returning({ id: classMembers.id })

    if (inserted.length > 0) cloned += 1
  }

  return cloned
}

export async function listLecturers(db: AppDatabase): Promise<Lecturer[]> {
  return db
    .select({
      id: lecturers.id,
      name: lecturers.name,
      phone: lecturers.phone,
      email: lecturers.email,
      note: lecturers.note,
    })
    .from(lecturers)
    .orderBy(asc(lecturers.name))
}

export interface UpsertLecturerInput {
  id?: string
  name: string
  phone?: string | null
  email?: string | null
  note?: string | null
}

export async function upsertLecturer(
  db: AppDatabase,
  input: UpsertLecturerInput,
): Promise<Lecturer> {
  const id = input.id ?? buildSlugId('lec', input.name)
  const phone = input.phone?.trim() ? normalizeWhatsAppNumber(input.phone) : null
  const email = input.email?.trim() ? input.email.trim() : null

  const rows = await db
    .insert(lecturers)
    .values({
      id,
      name: input.name.trim(),
      phone,
      email,
      note: input.note?.trim() ?? null,
    })
    .onConflictDoUpdate({
      target: lecturers.id,
      set: {
        name: input.name.trim(),
        phone,
        email,
        note: input.note?.trim() ?? null,
      },
    })
    .returning({
      id: lecturers.id,
      name: lecturers.name,
      phone: lecturers.phone,
      email: lecturers.email,
      note: lecturers.note,
    })

  return rows[0]!
}

export async function deleteLecturer(db: AppDatabase, id: string): Promise<boolean> {
  const deleted = await db
    .delete(lecturers)
    .where(eq(lecturers.id, id))
    .returning({ id: lecturers.id })
  return deleted.length > 0
}

export interface UpsertCourseInput {
  id?: string
  classId: string
  code?: string | null
  name: string
  sks: number
  groupNo?: number | null
  timeSlot?: string | null
  room?: string | null
  lecturerId?: string | null
  sortOrder?: number
}

export async function upsertCourse(
  db: AppDatabase,
  input: UpsertCourseInput,
): Promise<Course> {
  const id = input.id ?? buildSlugId(`crs-${input.classId}`, input.code ?? input.name)

  const rows = await db
    .insert(courses)
    .values({
      id,
      classId: input.classId,
      code: input.code?.trim() || null,
      name: input.name.trim(),
      sks: input.sks,
      groupNo: input.groupNo ?? null,
      timeSlot: input.timeSlot?.trim() || null,
      room: input.room?.trim() || null,
      lecturerId: input.lecturerId?.trim() || null,
      sortOrder: input.sortOrder ?? 0,
    })
    .onConflictDoUpdate({
      target: courses.id,
      set: {
        code: input.code?.trim() || null,
        name: input.name.trim(),
        sks: input.sks,
        groupNo: input.groupNo ?? null,
        timeSlot: input.timeSlot?.trim() || null,
        room: input.room?.trim() || null,
        lecturerId: input.lecturerId?.trim() || null,
        sortOrder: input.sortOrder ?? 0,
      },
    })
    .returning({
      id: courses.id,
      classId: courses.classId,
      code: courses.code,
      name: courses.name,
      sks: courses.sks,
      groupNo: courses.groupNo,
      timeSlot: courses.timeSlot,
      room: courses.room,
      lecturerId: courses.lecturerId,
      sortOrder: courses.sortOrder,
    })

  return rows[0]!
}

export async function deleteCourse(db: AppDatabase, id: string): Promise<boolean> {
  const deleted = await db
    .delete(courses)
    .where(eq(courses.id, id))
    .returning({ id: courses.id })
  return deleted.length > 0
}

export interface UpsertStudentInput {
  classId: string
  nim: string
  fullName: string
  phone?: string | null
  memberRole?: MemberRole
  isGuest?: boolean
  guestCourseIds?: string[]
}

/**
 * Inserts or updates a student in a class without overwriting existing
 * passwordHash or encryptedMentariToken on existing user accounts.
 */
export async function upsertClassStudent(
  db: AppDatabase,
  input: UpsertStudentInput,
): Promise<{ userId: string }> {
  const nim = input.nim.trim()
  const fullName = input.fullName.trim()
  const normalizedPhone = input.phone?.trim() ? normalizeWhatsAppNumber(input.phone) : null

  const existing = await findUserByLogin(db, nim)
  let userId: string

  if (existing) {
    userId = existing.id
    const updatePatch: Partial<typeof users.$inferInsert> = {
      fullName,
      updatedAt: new Date().toISOString(),
    }
    if (input.phone !== undefined) {
      updatePatch.phone = normalizedPhone
    }
    await db.update(users).set(updatePatch).where(eq(users.id, userId))
  } else {
    userId = buildSlugId('stu', nim)
    const passwordHash = await hashPassword(nim)
    await db.insert(users).values({
      id: userId,
      username: nim,
      passwordHash,
      fullName,
      nim,
      phone: normalizedPhone,
      role: 'student',
    })
  }

  const memberRole: MemberRole = input.memberRole ?? 'student'
  const isGuest = Boolean(input.isGuest)
  const guestCourseIds = input.guestCourseIds?.length
    ? JSON.stringify(input.guestCourseIds)
    : null

  await db
    .insert(classMembers)
    .values({
      id: `mem-${input.classId}-${userId}`,
      classId: input.classId,
      userId,
      memberRole,
      isGuest,
      guestCourseIds,
    })
    .onConflictDoUpdate({
      target: [classMembers.classId, classMembers.userId],
      set: {
        memberRole,
        isGuest,
        guestCourseIds,
      },
    })

  return { userId }
}

export async function bulkUpsertClassStudents(
  db: AppDatabase,
  classId: string,
  students: Array<Omit<UpsertStudentInput, 'classId'>>,
): Promise<number> {
  for (const s of students) {
    await upsertClassStudent(db, { ...s, classId })
  }
  return students.length
}

export async function removeClassMember(
  db: AppDatabase,
  classId: string,
  userId: string,
): Promise<boolean> {
  const deleted = await db
    .delete(classMembers)
    .where(and(eq(classMembers.classId, classId), eq(classMembers.userId, userId)))
    .returning({ id: classMembers.id })
  return deleted.length > 0
}
