import { asc, desc, eq, inArray } from 'drizzle-orm'
import type { AttendanceSession, AttendanceStatus, Course } from '#shared/types/domain'
import type { AppDatabase } from '../database/client'
import {
  attendanceRecords,
  attendanceSessions,
  classMembers,
  classes,
  courses,
  lecturers,
  semesters,
  users,
} from '../database/schema'

export interface PersonalSessionEntry {
  sessionId: string
  date: string
  meetingNo: number | null
  status: AttendanceStatus
  note: string | null
}

export interface PersonalCourseRecap {
  courseId: string
  courseCode: string | null
  courseName: string
  sks: number
  totalSessions: number
  present: number
  permit: number
  sick: number
  absent: number
  attendanceRate: number
  sessions: PersonalSessionEntry[]
}

export interface PersonalClassRecap {
  classId: string
  classCode: string
  className: string
  semesterId: string
  semesterCode: string
  semesterName: string
  courses: PersonalCourseRecap[]
}

export interface ClassStudentInfo {
  id: string
  nim: string
  fullName: string
  phone: string | null
  memberRole: 'pengurus' | 'student'
  isGuest: boolean
  guestCourseIds: string[]
}

export interface ClassAttendancePayload {
  courses: Course[]
  students: ClassStudentInfo[]
  sessions: AttendanceSession[]
}

export interface IncomingSyncSession {
  id: string
  courseId: string
  date: string
  meetingNo?: number | null
  note?: string | null
  updatedAt: number
  records: Record<string, AttendanceStatus>
}

function parseCourseIdsJson(raw: string | null): string[] {
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((id): id is string => typeof id === 'string')
  } catch {
    return []
  }
}

export async function getPersonalAttendanceRecap(
  db: AppDatabase,
  userId: string,
  options?: { semesterId?: string },
): Promise<PersonalClassRecap[]> {
  const memberships = await db
    .select({
      classId: classes.id,
      classCode: classes.code,
      className: classes.name,
      semesterId: semesters.id,
      semesterCode: semesters.code,
      semesterName: semesters.name,
    })
    .from(classMembers)
    .innerJoin(classes, eq(classMembers.classId, classes.id))
    .innerJoin(semesters, eq(classes.semesterId, semesters.id))
    .where(eq(classMembers.userId, userId))

  const filtered = options?.semesterId
    ? memberships.filter((m) => m.semesterId === options.semesterId)
    : memberships

  if (filtered.length === 0) return []

  const classIds = filtered.map((m) => m.classId)
  const courseRows = await db
    .select()
    .from(courses)
    .where(inArray(courses.classId, classIds))
    .orderBy(asc(courses.sortOrder), asc(courses.name))

  const sessionRows = await db
    .select()
    .from(attendanceSessions)
    .where(inArray(attendanceSessions.classId, classIds))
    .orderBy(desc(attendanceSessions.date), desc(attendanceSessions.id))

  const sessionIds = sessionRows.map((s) => s.id)
  const recordRows =
    sessionIds.length > 0
      ? await db
          .select()
          .from(attendanceRecords)
          .where(eq(attendanceRecords.userId, userId))
      : []

  const recordBySession = new Map<string, { status: AttendanceStatus; note: string | null }>()
  for (const r of recordRows) {
    recordBySession.set(r.sessionId, { status: r.status, note: r.note })
  }

  return filtered.map((mem) => {
    const clsCourses = courseRows.filter((c) => c.classId === mem.classId)
    const courseRecaps: PersonalCourseRecap[] = clsCourses.map((c) => {
      const clsSessions = sessionRows.filter((s) => s.courseId === c.id)
      const entries: PersonalSessionEntry[] = clsSessions.map((s) => {
        const rec = recordBySession.get(s.id)
        return {
          sessionId: s.id,
          date: s.date,
          meetingNo: s.meetingNo,
          status: rec?.status ?? 'present',
          note: rec?.note ?? null,
        }
      })

      let present = 0
      let permit = 0
      let sick = 0
      let absent = 0
      for (const e of entries) {
        if (e.status === 'present') present += 1
        else if (e.status === 'permit') permit += 1
        else if (e.status === 'sick') sick += 1
        else absent += 1
      }

      const totalSessions = entries.length
      const attendanceRate =
        totalSessions > 0 ? Math.round(((present + permit + sick) / totalSessions) * 100) : 100

      return {
        courseId: c.id,
        courseCode: c.code,
        courseName: c.name,
        sks: c.sks,
        totalSessions,
        present,
        permit,
        sick,
        absent,
        attendanceRate,
        sessions: entries,
      }
    })

    return {
      ...mem,
      courses: courseRecaps,
    }
  })
}

async function hydrateClassSessions(
  db: AppDatabase,
  classId: string,
): Promise<AttendanceSession[]> {
  const sessionRows = await db
    .select()
    .from(attendanceSessions)
    .where(eq(attendanceSessions.classId, classId))
    .orderBy(desc(attendanceSessions.date), desc(attendanceSessions.id))

  const sessionIds = sessionRows.map((s) => s.id)
  const recordRows =
    sessionIds.length > 0
      ? await db
          .select()
          .from(attendanceRecords)
          .where(inArray(attendanceRecords.sessionId, sessionIds))
      : []

  const recordsBySession = new Map<string, Record<string, AttendanceStatus>>()
  for (const r of recordRows) {
    const map = recordsBySession.get(r.sessionId) ?? {}
    map[r.userId] = r.status
    recordsBySession.set(r.sessionId, map)
  }

  return sessionRows.map((s) => ({
    id: s.id,
    classId: s.classId,
    courseId: s.courseId,
    date: s.date,
    meetingNo: s.meetingNo,
    note: s.note,
    updatedAt: s.updatedAt,
    records: recordsBySession.get(s.id) ?? {},
  }))
}

export async function getClassAttendanceData(
  db: AppDatabase,
  classId: string,
): Promise<ClassAttendancePayload> {
  const courseRows = await db
    .select({
      id: courses.id,
      classId: courses.classId,
      code: courses.code,
      name: courses.name,
      sks: courses.sks,
      groupNo: courses.groupNo,
      timeSlot: courses.timeSlot,
      room: courses.room,
      lecturerId: courses.lecturerId,
      lecturerName: lecturers.name,
      sortOrder: courses.sortOrder,
    })
    .from(courses)
    .leftJoin(lecturers, eq(courses.lecturerId, lecturers.id))
    .where(eq(courses.classId, classId))
    .orderBy(asc(courses.sortOrder), asc(courses.name))

  const memberRows = await db
    .select({
      id: users.id,
      nim: users.nim,
      username: users.username,
      fullName: users.fullName,
      phone: users.phone,
      memberRole: classMembers.memberRole,
      isGuest: classMembers.isGuest,
      guestCourseIds: classMembers.guestCourseIds,
    })
    .from(classMembers)
    .innerJoin(users, eq(classMembers.userId, users.id))
    .where(eq(classMembers.classId, classId))
    .orderBy(asc(users.fullName))

  const students: ClassStudentInfo[] = memberRows.map((m) => ({
    id: m.id,
    nim: m.nim ?? m.username,
    fullName: m.fullName,
    phone: m.phone,
    memberRole: m.memberRole,
    isGuest: m.isGuest,
    guestCourseIds: parseCourseIdsJson(m.guestCourseIds),
  }))

  const sessions = await hydrateClassSessions(db, classId)
  return { courses: courseRows, students, sessions }
}

const VALID_STATUSES = new Set<AttendanceStatus>(['present', 'permit', 'sick', 'absent'])

export async function syncAttendanceSessions(
  db: AppDatabase,
  classId: string,
  incomingSessions: IncomingSyncSession[],
  actorUserId: string | null,
): Promise<AttendanceSession[]> {
  for (const sess of incomingSessions) {
    const existingRows = await db
      .select({ updatedAt: attendanceSessions.updatedAt })
      .from(attendanceSessions)
      .where(eq(attendanceSessions.id, sess.id))
      .limit(1)

    const existingUpdatedAt = existingRows[0]?.updatedAt ?? 0
    if (sess.updatedAt < existingUpdatedAt) {
      continue
    }

    await db
      .insert(attendanceSessions)
      .values({
        id: sess.id,
        classId,
        courseId: sess.courseId,
        date: sess.date,
        meetingNo: sess.meetingNo ?? null,
        note: sess.note ?? null,
        createdById: actorUserId,
        updatedAt: sess.updatedAt,
      })
      .onConflictDoUpdate({
        target: attendanceSessions.id,
        set: {
          courseId: sess.courseId,
          date: sess.date,
          meetingNo: sess.meetingNo ?? null,
          note: sess.note ?? null,
          createdById: actorUserId,
          updatedAt: sess.updatedAt,
        },
      })

    await db.delete(attendanceRecords).where(eq(attendanceRecords.sessionId, sess.id))
    for (const [userId, status] of Object.entries(sess.records)) {
      if (!VALID_STATUSES.has(status)) continue
      await db
        .insert(attendanceRecords)
        .values({ sessionId: sess.id, userId, status })
        .onConflictDoNothing()
    }
  }

  return hydrateClassSessions(db, classId)
}
