// @vitest-environment node
import { createClient } from '@libsql/client'
import { describe, expect, it } from 'vitest'
import { createDbFromClient } from '../../../server/database/client'
import { ensureDatabaseTables } from '../../../server/database/bootstrap'
import {
  classMembers,
  classes,
  courses,
  lecturers,
  semesters,
  users,
} from '../../../server/database/schema'
import {
  getClassAttendanceData,
  getPersonalAttendanceRecap,
  syncAttendanceSessions,
} from '../../../server/repositories/attendance.repo'

async function setupAttendanceDb() {
  const client = createClient({ url: ':memory:' })
  const db = createDbFromClient(client)
  await ensureDatabaseTables(client)

  await db.insert(semesters).values([
    { id: 'sem-1', code: '20261', name: 'Ganjil 2026/2027', isActive: true },
    { id: 'sem-2', code: '20262', name: 'Genap 2026/2027', isActive: false },
  ])
  await db.insert(classes).values({
    id: 'cls-1',
    code: '03SIFE003',
    name: 'Kelas 03SIFE003',
    programStudy: 'Sistem Informasi',
    semesterId: 'sem-1',
    isDefault: true,
  })
  await db.insert(lecturers).values({ id: 'lec-1', name: 'Pak Harits' })
  await db.insert(courses).values({
    id: 'crs-1',
    classId: 'cls-1',
    code: '22SIF0103',
    name: 'Java I',
    sks: 3,
    lecturerId: 'lec-1',
    sortOrder: 0,
  })
  await db.insert(users).values([
    {
      id: 'u1',
      username: '25101',
      passwordHash: 'hash',
      fullName: 'ADAM',
      nim: '25101',
      role: 'student',
    },
    {
      id: 'u2',
      username: '25102',
      passwordHash: 'hash',
      fullName: 'BINTANG',
      nim: '25102',
      role: 'student',
    },
  ])
  await db.insert(classMembers).values([
    {
      id: 'm1',
      classId: 'cls-1',
      userId: 'u1',
      memberRole: 'student',
      isGuest: false,
    },
    {
      id: 'm2',
      classId: 'cls-1',
      userId: 'u2',
      memberRole: 'student',
      isGuest: true,
      guestCourseIds: JSON.stringify(['crs-1']),
    },
  ])

  return { client, db }
}

describe('server/repositories/attendance.repo', () => {
  it('syncs sessions with last-write-wins timestamp resolution and hydrates class data', async () => {
    const { client, db } = await setupAttendanceDb()

    const initial = await syncAttendanceSessions(
      db,
      'cls-1',
      [
        {
          id: 'sess-1',
          courseId: 'crs-1',
          date: '2026-09-05',
          meetingNo: 1,
          updatedAt: 2000,
          records: { u1: 'present', u2: 'permit' },
        },
        {
          id: 'sess-2',
          courseId: 'crs-1',
          date: '2026-09-12',
          meetingNo: 2,
          updatedAt: 2000,
          records: { u1: 'absent', u2: 'sick' },
        },
      ],
      'u1',
    )
    expect(initial).toHaveLength(2)

    // Older timestamp should be ignored
    const afterStale = await syncAttendanceSessions(
      db,
      'cls-1',
      [
        {
          id: 'sess-1',
          courseId: 'crs-1',
          date: '2026-09-05',
          meetingNo: 1,
          updatedAt: 1000,
          records: { u1: 'absent' },
        },
      ],
      'u1',
    )
    const s1 = afterStale.find((s) => s.id === 'sess-1')
    expect(s1?.records.u1).toBe('present')

    // Newer timestamp should overwrite
    const afterFresh = await syncAttendanceSessions(
      db,
      'cls-1',
      [
        {
          id: 'sess-1',
          courseId: 'crs-1',
          date: '2026-09-05',
          meetingNo: 1,
          updatedAt: 3000,
          records: { u1: 'sick', u2: 'present' },
        },
      ],
      'u1',
    )
    expect(afterFresh.find((s) => s.id === 'sess-1')?.records.u1).toBe('sick')

    const classData = await getClassAttendanceData(db, 'cls-1')
    expect(classData.courses).toHaveLength(1)
    expect(classData.students).toHaveLength(2)
    expect(classData.students[1]?.guestCourseIds).toEqual(['crs-1'])

    client.close()
  })

  it('computes personal attendance recap and filters by semester', async () => {
    const { client, db } = await setupAttendanceDb()
    await syncAttendanceSessions(
      db,
      'cls-1',
      [
        {
          id: 's1',
          courseId: 'crs-1',
          date: '2026-09-05',
          meetingNo: 1,
          updatedAt: 1000,
          records: { u1: 'present' },
        },
        {
          id: 's2',
          courseId: 'crs-1',
          date: '2026-09-12',
          meetingNo: 2,
          updatedAt: 1000,
          records: { u1: 'absent' },
        },
        {
          id: 's3',
          courseId: 'crs-1',
          date: '2026-09-19',
          meetingNo: 3,
          updatedAt: 1000,
          records: { u1: 'permit' },
        },
        {
          id: 's4',
          courseId: 'crs-1',
          date: '2026-09-26',
          meetingNo: 4,
          updatedAt: 1000,
          records: { u1: 'sick' },
        },
      ],
      'u1',
    )

    const recap = await getPersonalAttendanceRecap(db, 'u1')
    expect(recap).toHaveLength(1)
    const courseRecap = recap[0]?.courses[0]
    expect(courseRecap?.totalSessions).toBe(4)
    expect(courseRecap?.present).toBe(1)
    expect(courseRecap?.permit).toBe(1)
    expect(courseRecap?.sick).toBe(1)
    expect(courseRecap?.absent).toBe(1)
    expect(courseRecap?.attendanceRate).toBe(75)

    expect(await getPersonalAttendanceRecap(db, 'u1', { semesterId: 'sem-2' })).toEqual([])
    expect(await getPersonalAttendanceRecap(db, 'ghost')).toEqual([])

    client.close()
  })
})
