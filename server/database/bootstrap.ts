import type { Client } from '@libsql/client'
import { eq } from 'drizzle-orm'
import { getPekanLabel, getPekanSortOrder, parsePekanDateRange } from '#shared/utils/week'
import { hashPassword } from '../utils/password'
import { getDb, getLibsqlClient, type AppDatabase } from './client'
import {
  academicCalendar,
  attendanceRecords,
  attendanceSessions,
  classMembers,
  classes,
  courses,
  lecturers,
  scheduleItems,
  scheduleWeeks,
  semesters,
  users,
} from './schema'

const TABLE_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS semesters (
    id TEXT PRIMARY KEY NOT NULL,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    start_date TEXT,
    end_date TEXT,
    is_active INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS classes (
    id TEXT PRIMARY KEY NOT NULL,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    program_study TEXT NOT NULL DEFAULT 'Sistem Informasi',
    semester_id TEXT NOT NULL REFERENCES semesters(id) ON DELETE CASCADE,
    is_default INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS classes_semester_idx ON classes(semester_id)`,
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY NOT NULL,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    nim TEXT UNIQUE,
    phone TEXT,
    role TEXT NOT NULL DEFAULT 'student',
    encrypted_mentari_token TEXT,
    mentari_token_updated_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS class_members (
    id TEXT PRIMARY KEY NOT NULL,
    class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    member_role TEXT NOT NULL DEFAULT 'student',
    is_guest INTEGER NOT NULL DEFAULT 0,
    guest_course_ids TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS class_members_class_user_uidx ON class_members(class_id, user_id)`,
  `CREATE INDEX IF NOT EXISTS class_members_user_idx ON class_members(user_id)`,
  `CREATE TABLE IF NOT EXISTS lecturers (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    note TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS courses (
    id TEXT PRIMARY KEY NOT NULL,
    class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    code TEXT,
    name TEXT NOT NULL,
    sks INTEGER NOT NULL DEFAULT 2,
    group_no INTEGER,
    time_slot TEXT,
    room TEXT,
    lecturer_id TEXT REFERENCES lecturers(id) ON DELETE SET NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS courses_class_idx ON courses(class_id)`,
  `CREATE TABLE IF NOT EXISTS schedule_weeks (
    id TEXT PRIMARY KEY NOT NULL,
    class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    week_code TEXT NOT NULL,
    sort_order REAL NOT NULL,
    label TEXT NOT NULL,
    daring_start_date TEXT,
    daring_end_date TEXT,
    luring_date TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS schedule_weeks_class_week_uidx ON schedule_weeks(class_id, week_code)`,
  `CREATE TABLE IF NOT EXISTS schedule_items (
    id TEXT PRIMARY KEY NOT NULL,
    week_id TEXT NOT NULL REFERENCES schedule_weeks(id) ON DELETE CASCADE,
    course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    mode TEXT NOT NULL,
    meetings_json TEXT NOT NULL,
    time_override TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS schedule_items_week_idx ON schedule_items(week_id)`,
  `CREATE TABLE IF NOT EXISTS agendas (
    id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
    class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    course_id TEXT REFERENCES courses(id) ON DELETE SET NULL,
    course_name_snapshot TEXT NOT NULL,
    week_code TEXT NOT NULL,
    meeting_no INTEGER,
    title TEXT NOT NULL,
    description TEXT,
    deadline_type TEXT NOT NULL DEFAULT 'week_only',
    deadline_date TEXT,
    deadline_time TEXT,
    is_completed INTEGER NOT NULL DEFAULT 0,
    created_by_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS agendas_class_week_idx ON agendas(class_id, week_code)`,
  `CREATE TABLE IF NOT EXISTS attendance_sessions (
    id TEXT PRIMARY KEY NOT NULL,
    class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    meeting_no INTEGER,
    note TEXT,
    created_by_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    updated_at INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS attendance_sessions_class_date_idx ON attendance_sessions(class_id, date)`,
  `CREATE TABLE IF NOT EXISTS attendance_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
    session_id TEXT NOT NULL REFERENCES attendance_sessions(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status TEXT NOT NULL,
    note TEXT
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS attendance_records_session_user_uidx ON attendance_records(session_id, user_id)`,
  `CREATE INDEX IF NOT EXISTS attendance_records_user_idx ON attendance_records(user_id)`,
  `CREATE TABLE IF NOT EXISTS academic_calendar (
    id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
    semester_id TEXT NOT NULL REFERENCES semesters(id) ON DELETE CASCADE,
    class_id TEXT REFERENCES classes(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'event',
    start_date TEXT NOT NULL,
    end_date TEXT,
    color TEXT NOT NULL DEFAULT '#3b82f6',
    description TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS academic_calendar_semester_date_idx ON academic_calendar(semester_id, start_date)`,
]

export interface Sife003ScheduleEntry {
  mata_kuliah: string
  pertemuan: number[]
  jam?: string
}

export interface Sife003ScheduleWeek {
  pekan: string
  tanggal_daring?: string
  tanggal_luring?: string
  daring?: Sife003ScheduleEntry[]
  luring?: Sife003ScheduleEntry[]
}

export interface Sife003ScheduleData {
  akademik: {
    kelas: string
    semester: string
  }
  master_mata_kuliah: Array<{
    kode: string
    nama: string
    sks: number
    kelompok?: number
    jam?: string
    dosen?: string
  }>
  jadwal_per_pekan: Sife003ScheduleWeek[]
}

export interface Sife003AttendanceData {
  courses?: Array<{
    id: string
    code?: string
    name: string
    lecturer?: string
    time?: string
  }>
  mainStudents?: Array<{
    id: string
    nim: string
    name: string
    phone?: string
    isGuest?: boolean
    courseIds?: string[]
  }>
  sessions?: Array<{
    id: string
    courseId: string
    date: string
    meetingNo?: number
    updatedAt?: number
    records?: Record<string, 'present' | 'permit' | 'sick' | 'absent'>
  }>
}

export interface Sife003HolidaysData {
  data?: Array<{
    date: string
    name: string
    is_cuti_bersama?: boolean
  }>
}

export interface Sife003SeedInput {
  schedule?: Sife003ScheduleData
  attendance?: Sife003AttendanceData
  holidays?: Sife003HolidaysData
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function trimDashes(value: string): string {
  let start = 0
  let end = value.length
  while (start < end && value[start] === '-') start += 1
  while (end > start && value[end - 1] === '-') end -= 1
  return value.slice(start, end)
}

function slugId(prefix: string, raw: string): string {
  const clean = trimDashes(raw.toLowerCase().replace(/[^a-z0-9]+/g, '-')).slice(0, 48)
  return `${prefix}-${clean}`
}

async function ensureCoursesRoomColumn(client: Client): Promise<void> {
  const result = await client.execute('PRAGMA table_info(courses)')
  const hasRoom = result.rows.some((row) => row.name === 'room')
  if (!hasRoom) {
    await client.execute('ALTER TABLE courses ADD COLUMN room TEXT')
  }
}

export async function ensureDatabaseTables(client: Client): Promise<void> {
  for (const statement of TABLE_STATEMENTS) {
    await client.execute(statement)
  }
  await ensureCoursesRoomColumn(client)
}

const SAFE_TABLE_NAME_REGEX = /^[A-Za-z_]\w*$/

export async function resetDatabaseTables(client: Client): Promise<string[]> {
  const result = await client.execute(
    `SELECT name FROM sqlite_master
     WHERE type = 'table'
       AND name NOT LIKE 'sqlite_%'
       AND name NOT LIKE '_litestream_%'`,
  )

  const tableNames = result.rows
    .map((row) => (typeof row.name === 'string' ? row.name : ''))
    .filter((name) => SAFE_TABLE_NAME_REGEX.test(name))

  if (tableNames.length > 0) {
    // Use executeMultiple so PRAGMA foreign_keys = OFF and all DROP TABLE statements
    // execute on a single Hrana stream (required for stateless Turso HTTP connections).
    const dropSql = [
      'PRAGMA foreign_keys = OFF;',
      ...tableNames.map((tableName) => `DROP TABLE IF EXISTS "${tableName}";`),
      'PRAGMA foreign_keys = ON;',
    ].join('\n')
    await client.executeMultiple(dropSql)
  }

  await ensureDatabaseTables(client)
  return tableNames
}

export async function seedDefaultAdmin(
  db: AppDatabase,
  defaultPassword?: string,
): Promise<boolean> {
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.role, 'superadmin'))
    .limit(1)

  if (existing.length > 0) return false

  const configured = defaultPassword ?? process.env.DEFAULT_ADMIN_PASSWORD ?? ''
  if (!configured && process.env.NODE_ENV === 'production') {
    console.warn('DEFAULT_ADMIN_PASSWORD tidak diset; melewati pembuatan akun admin otomatis.')
    return false
  }

  const passwordToHash = configured || 'admin123'
  const passwordHash = await hashPassword(passwordToHash)

  await db
    .insert(users)
    .values({
      id: 'user-superadmin-default',
      username: 'admin',
      passwordHash,
      fullName: 'Administrator SI-KEMARI',
      role: 'superadmin',
    })
    .onConflictDoNothing()

  return true
}

async function seedSemesterAndClass(
  db: AppDatabase,
  schedule: Sife003ScheduleData,
): Promise<{ semesterId: string; classId: string }> {
  const semCode = /\((\d+)\)/.exec(schedule.akademik.semester)?.[1] ?? '20261'
  const classCode = schedule.akademik.kelas || '03SIFE003'
  const semesterId = `sem-${semCode}`
  const classId = `cls-${classCode.toLowerCase()}`

  await db
    .insert(semesters)
    .values({
      id: semesterId,
      code: semCode,
      name: schedule.akademik.semester,
      isActive: true,
    })
    .onConflictDoNothing()

  await db
    .insert(classes)
    .values({
      id: classId,
      code: classCode,
      name: `Kelas ${classCode}`,
      programStudy: 'Sistem Informasi',
      semesterId,
      isDefault: true,
    })
    .onConflictDoNothing()

  return { semesterId, classId }
}

async function seedLecturersAndCourses(
  db: AppDatabase,
  classId: string,
  schedule: Sife003ScheduleData,
): Promise<Map<string, string>> {
  const courseIdByName = new Map<string, string>()

  for (let i = 0; i < schedule.master_mata_kuliah.length; i++) {
    const item = schedule.master_mata_kuliah[i]!
    let lecturerId: string | null = null

    if (item.dosen?.trim()) {
      lecturerId = slugId('lec', item.dosen)
      await db
        .insert(lecturers)
        .values({ id: lecturerId, name: item.dosen.trim() })
        .onConflictDoNothing()
    }

    const courseId = slugId(`crs-${classId}`, item.kode || item.nama)
    await db
      .insert(courses)
      .values({
        id: courseId,
        classId,
        code: item.kode || null,
        name: item.nama,
        sks: item.sks,
        groupNo: item.kelompok ?? null,
        timeSlot: item.jam ?? null,
        lecturerId,
        sortOrder: i,
      })
      .onConflictDoNothing()

    courseIdByName.set(item.nama.trim().toLowerCase(), courseId)
  }

  return courseIdByName
}

async function seedScheduleWeeksAndItems(
  db: AppDatabase,
  classId: string,
  schedule: Sife003ScheduleData,
  courseIdByName: Map<string, string>,
): Promise<void> {
  for (const week of schedule.jadwal_per_pekan) {
    const weekId = slugId(`wk-${classId}`, week.pekan)
    const range = parsePekanDateRange(week.tanggal_daring)

    await db
      .insert(scheduleWeeks)
      .values({
        id: weekId,
        classId,
        weekCode: week.pekan,
        sortOrder: getPekanSortOrder(week.pekan),
        label: getPekanLabel(week.pekan),
        daringStartDate: range ? toIsoDate(range.start) : null,
        daringEndDate: range ? toIsoDate(range.end) : null,
        luringDate: week.tanggal_luring ?? null,
      })
      .onConflictDoNothing()

    const entries: Array<{ mode: 'daring' | 'luring'; entry: Sife003ScheduleEntry; idx: number }> = []
    ;(week.daring ?? []).forEach((entry, idx) => entries.push({ mode: 'daring', entry, idx }))
    ;(week.luring ?? []).forEach((entry, idx) => entries.push({ mode: 'luring', entry, idx }))

    for (const { mode, entry, idx } of entries) {
      const courseId = courseIdByName.get(entry.mata_kuliah.trim().toLowerCase())
      if (!courseId) continue
      await db
        .insert(scheduleItems)
        .values({
          id: `${weekId}-${mode}-${idx}`,
          weekId,
          courseId,
          mode,
          meetingsJson: JSON.stringify(entry.pertemuan),
          timeOverride: entry.jam ?? null,
        })
        .onConflictDoNothing()
    }
  }
}

async function seedStudentsAndAttendance(
  db: AppDatabase,
  classId: string,
  attendance: Sife003AttendanceData,
  courseIdByName: Map<string, string>,
): Promise<void> {
  const courseIdMap = new Map<string, string>()
  for (const oldCourse of attendance.courses ?? []) {
    const matched = courseIdByName.get(oldCourse.name.trim().toLowerCase())
    if (matched) courseIdMap.set(oldCourse.id, matched)
  }

  for (const student of attendance.mainStudents ?? []) {
    const passwordHash = await hashPassword(student.nim)
    await db
      .insert(users)
      .values({
        id: student.id,
        username: student.nim,
        passwordHash,
        fullName: student.name,
        nim: student.nim,
        phone: student.phone ?? null,
        role: 'student',
      })
      .onConflictDoNothing()

    await db
      .insert(classMembers)
      .values({
        id: `mem-${classId}-${student.id}`,
        classId,
        userId: student.id,
        memberRole: 'student',
        isGuest: Boolean(student.isGuest),
        guestCourseIds: student.courseIds?.length
          ? JSON.stringify(student.courseIds.map((cid) => courseIdMap.get(cid) ?? cid))
          : null,
      })
      .onConflictDoNothing()
  }

  for (const sess of attendance.sessions ?? []) {
    const mappedCourseId = courseIdMap.get(sess.courseId)
    if (!mappedCourseId) continue

    await db
      .insert(attendanceSessions)
      .values({
        id: sess.id,
        classId,
        courseId: mappedCourseId,
        date: sess.date,
        meetingNo: sess.meetingNo ?? null,
        updatedAt: sess.updatedAt ?? Date.now(),
      })
      .onConflictDoNothing()

    for (const [userId, status] of Object.entries(sess.records ?? {})) {
      await db
        .insert(attendanceRecords)
        .values({ sessionId: sess.id, userId, status })
        .onConflictDoNothing()
    }
  }
}

export async function seedFromSife003Data(
  db: AppDatabase,
  payload: Sife003SeedInput,
): Promise<{ semesterId: string | null; classId: string | null }> {
  if (!payload.schedule) return { semesterId: null, classId: null }

  const { semesterId, classId } = await seedSemesterAndClass(db, payload.schedule)
  const courseIdByName = await seedLecturersAndCourses(db, classId, payload.schedule)
  await seedScheduleWeeksAndItems(db, classId, payload.schedule, courseIdByName)

  if (payload.attendance) {
    await seedStudentsAndAttendance(db, classId, payload.attendance, courseIdByName)
  }

  for (const holiday of payload.holidays?.data ?? []) {
    await db
      .insert(academicCalendar)
      .values({
        semesterId,
        title: holiday.is_cuti_bersama ? `${holiday.name} (Cuti Bersama)` : holiday.name,
        category: 'nasional',
        startDate: holiday.date,
        color: '#ef4444',
      })
      .onConflictDoNothing()
  }

  return { semesterId, classId }
}

let bootstrapPromise: Promise<void> | null = null

export async function ensureDatabaseReady(explicitDb?: AppDatabase): Promise<AppDatabase> {
  if (explicitDb) return explicitDb

  bootstrapPromise ??= (async () => {
    const client = getLibsqlClient()
    const db = getDb()
    await ensureDatabaseTables(client)
    await seedDefaultAdmin(db)
  })().catch((err) => {
    bootstrapPromise = null
    throw err
  })

  await bootstrapPromise
  return getDb()
}
