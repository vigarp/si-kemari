import { like } from 'drizzle-orm'
import { getPekanLabel, getPekanSortOrder } from '#shared/utils/week'
import { hashPassword } from '../utils/password'
import type { AppDatabase } from './client'
import {
  academicCalendar,
  agendas,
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

export const DEMO_PREFIX = 'demo-'
export const DEMO_DEFAULT_PASSWORD = 'demo1234'

export interface DemoSeedSummary {
  semesters: number
  classes: number
  lecturers: number
  courses: number
  scheduleWeeks: number
  scheduleItems: number
  agendas: number
  calendarEvents: number
  users: number
  classMembers: number
  attendanceSessions: number
  attendanceRecords: number
}

export interface DemoCleanSummary {
  semesters: number
  classes: number
  lecturers: number
  courses: number
  scheduleWeeks: number
  scheduleItems: number
  agendas: number
  calendarEvents: number
  users: number
  classMembers: number
  attendanceSessions: number
  attendanceRecords: number
}

type AttendanceStatus = 'present' | 'permit' | 'sick' | 'absent'

const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const

const MAIN_SEMESTER_ID = 'demo-sem-20262'
const ARCHIVE_SEMESTER_ID = 'demo-sem-20261'
const MAIN_CLASS_ID = 'demo-cls-04sife003'
const SECOND_CLASS_ID = 'demo-cls-04sife004'
const ARCHIVE_CLASS_ID = 'demo-cls-03sife003'

const DEMO_SEMESTERS = [
  {
    id: MAIN_SEMESTER_ID,
    code: 'DEMO-20262',
    name: 'Genap 2026/2027 (Simulasi)',
    startOffset: -30,
    endOffset: 90,
    isActive: true,
  },
  {
    id: ARCHIVE_SEMESTER_ID,
    code: 'DEMO-20261',
    name: 'Ganjil 2026/2027 (Simulasi)',
    startOffset: -200,
    endOffset: -60,
    isActive: false,
  },
] as const

const DEMO_CLASSES = [
  {
    id: MAIN_CLASS_ID,
    code: '04SIFE003',
    name: '04SIFE003',
    programStudy: 'Sistem Informasi',
    semesterId: MAIN_SEMESTER_ID,
    isDefault: true,
  },
  {
    id: SECOND_CLASS_ID,
    code: '04SIFE004',
    name: '04SIFE004',
    programStudy: 'Sistem Informasi',
    semesterId: MAIN_SEMESTER_ID,
    isDefault: false,
  },
  {
    id: ARCHIVE_CLASS_ID,
    code: '03SIFE003-DEMO',
    name: '03SIFE003 (Arsip)',
    programStudy: 'Sistem Informasi',
    semesterId: ARCHIVE_SEMESTER_ID,
    isDefault: false,
  },
] as const

const DEMO_LECTURERS = [
  {
    id: 'demo-lec-1',
    name: 'Dr. Hendra Wijaya, S.Kom., M.Kom.',
    phone: '081200010001',
    email: 'hendra.wijaya@demo.unpam.ac.id',
    note: 'Koordinator Pemrograman & Arsitektur Perangkat Lunak',
  },
  {
    id: 'demo-lec-2',
    name: 'Rina Marlina, S.T., M.T.I.',
    phone: '081200010002',
    email: 'rina.marlina@demo.unpam.ac.id',
    note: 'Pengampu Rekayasa Web & UX',
  },
  {
    id: 'demo-lec-3',
    name: 'Budi Santoso, S.Kom., M.Kom.',
    phone: '081200010003',
    email: 'budi.santoso@demo.unpam.ac.id',
    note: 'Pengampu Basis Data Lanjut',
  },
  {
    id: 'demo-lec-4',
    name: 'Dewi Anggraini, S.Si., M.Si.',
    phone: '081200010004',
    email: 'dewi.anggraini@demo.unpam.ac.id',
    note: 'Pengampu Statistika & Analitika Data',
  },
  {
    id: 'demo-lec-5',
    name: 'Fajar Nugroho, S.Kom., M.Sc.',
    phone: '081200010005',
    email: 'fajar.nugroho@demo.unpam.ac.id',
    note: 'Pengampu Jaringan & Keamanan Informasi',
  },
  {
    id: 'demo-lec-6',
    name: 'Siti Rahmawati, S.E., M.M.',
    phone: '081200010006',
    email: 'siti.rahmawati@demo.unpam.ac.id',
    note: 'Pengampu Manajemen Proyek TI',
  },
  {
    id: 'demo-lec-7',
    name: 'Arif Pratama, S.Kom., M.Kom.',
    phone: '081200010007',
    email: 'arif.pratama@demo.unpam.ac.id',
    note: 'Pengampu Pemrograman Mobile',
  },
  {
    id: 'demo-lec-8',
    name: 'Nadia Kusuma, S.Kom., M.T.I.',
    phone: '081200010008',
    email: 'nadia.kusuma@demo.unpam.ac.id',
    note: 'Pengampu Sistem Informasi Enterprise',
  },
] as const

interface DemoCourseSeed {
  id: string
  classId: string
  code: string
  name: string
  sks: number
  groupNo: number
  timeSlot: string
  room: string
  lecturerId: string
  sortOrder: number
}

const DEMO_COURSES: DemoCourseSeed[] = [
  // 04SIFE003 — 8 courses (22 SKS)
  { id: 'demo-crs-main-1', classId: MAIN_CLASS_ID, code: '22SIF0201', name: 'Arsitektur & Pemrograman Web', sks: 3, groupNo: 1, timeSlot: '07.40 - 09.20', room: 'Viktor B.301', lecturerId: 'demo-lec-2', sortOrder: 0 },
  { id: 'demo-crs-main-2', classId: MAIN_CLASS_ID, code: '22SIF0202', name: 'Basis Data Lanjut', sks: 3, groupNo: 1, timeSlot: '09.20 - 11.00', room: 'Lab SI-1', lecturerId: 'demo-lec-3', sortOrder: 1 },
  { id: 'demo-crs-main-3', classId: MAIN_CLASS_ID, code: '22SIF0203', name: 'Analitika Data & Statistika', sks: 3, groupNo: 2, timeSlot: '11.00 - 12.40', room: 'Viktor C.405', lecturerId: 'demo-lec-4', sortOrder: 2 },
  { id: 'demo-crs-main-4', classId: MAIN_CLASS_ID, code: '22SIF0204', name: 'Keamanan Informasi', sks: 3, groupNo: 2, timeSlot: '13.20 - 15.00', room: 'Lab SI-2', lecturerId: 'demo-lec-5', sortOrder: 3 },
  { id: 'demo-crs-main-5', classId: MAIN_CLASS_ID, code: '22SIF0205', name: 'Manajemen Proyek Sistem Informasi', sks: 2, groupNo: 1, timeSlot: '15.00 - 16.40', room: 'Viktor A.204', lecturerId: 'demo-lec-6', sortOrder: 4 },
  { id: 'demo-crs-main-6', classId: MAIN_CLASS_ID, code: '22SIF0206', name: 'Pemrograman Mobile (Flutter)', sks: 3, groupNo: 2, timeSlot: '08.00 - 09.40', room: 'Lab Mobile-1', lecturerId: 'demo-lec-7', sortOrder: 5 },
  { id: 'demo-crs-main-7', classId: MAIN_CLASS_ID, code: '22SIF0207', name: 'Sistem Informasi Enterprise (ERP)', sks: 3, groupNo: 1, timeSlot: '09.40 - 11.20', room: 'Viktor B.308', lecturerId: 'demo-lec-8', sortOrder: 6 },
  { id: 'demo-crs-main-8', classId: MAIN_CLASS_ID, code: '22SIF0208', name: 'Rekayasa Perangkat Lunak', sks: 2, groupNo: 1, timeSlot: '13.00 - 14.40', room: 'Viktor C.302', lecturerId: 'demo-lec-1', sortOrder: 7 },
  // 04SIFE004 — 4 courses
  { id: 'demo-crs-sec-1', classId: SECOND_CLASS_ID, code: '22SIF0201', name: 'Arsitektur & Pemrograman Web', sks: 3, groupNo: 3, timeSlot: '09.20 - 11.00', room: 'Viktor B.302', lecturerId: 'demo-lec-2', sortOrder: 0 },
  { id: 'demo-crs-sec-2', classId: SECOND_CLASS_ID, code: '22SIF0202', name: 'Basis Data Lanjut', sks: 3, groupNo: 3, timeSlot: '11.00 - 12.40', room: 'Lab SI-3', lecturerId: 'demo-lec-3', sortOrder: 1 },
  { id: 'demo-crs-sec-3', classId: SECOND_CLASS_ID, code: '22SIF0204', name: 'Keamanan Informasi', sks: 3, groupNo: 4, timeSlot: '13.20 - 15.00', room: 'Viktor A.305', lecturerId: 'demo-lec-5', sortOrder: 2 },
  { id: 'demo-crs-sec-4', classId: SECOND_CLASS_ID, code: '22SIF0205', name: 'Manajemen Proyek Sistem Informasi', sks: 2, groupNo: 3, timeSlot: '15.00 - 16.40', room: 'Viktor A.206', lecturerId: 'demo-lec-6', sortOrder: 3 },
  // 03SIFE003 (Archive) — 4 courses
  { id: 'demo-crs-arc-1', classId: ARCHIVE_CLASS_ID, code: '22SIF0101', name: 'Pemrograman Berorientasi Obyek', sks: 3, groupNo: 1, timeSlot: '07.40 - 09.20', room: 'Lab SI-1', lecturerId: 'demo-lec-1', sortOrder: 0 },
  { id: 'demo-crs-arc-2', classId: ARCHIVE_CLASS_ID, code: '22SIF0102', name: 'Interaksi Manusia & Komputer', sks: 2, groupNo: 1, timeSlot: '09.20 - 11.00', room: 'Viktor B.205', lecturerId: 'demo-lec-2', sortOrder: 1 },
  { id: 'demo-crs-arc-3', classId: ARCHIVE_CLASS_ID, code: '22SIF0103', name: 'Sistem Basis Data', sks: 3, groupNo: 1, timeSlot: '11.00 - 12.40', room: 'Lab SI-2', lecturerId: 'demo-lec-3', sortOrder: 2 },
  { id: 'demo-crs-arc-4', classId: ARCHIVE_CLASS_ID, code: '22SIF0104', name: 'Jaringan Komputer', sks: 3, groupNo: 2, timeSlot: '13.20 - 15.00', room: 'Lab Jaringan-1', lecturerId: 'demo-lec-5', sortOrder: 3 },
]

const DEMO_STUDENT_NAMES = [
  'Aditya Mahendra',
  'Bagas Setiawan',
  'Citra Lestari',
  'Dimas Saputra',
  'Eka Putri Rahayu',
  'Farhan Kurniawan',
  'Gita Permatasari',
  'Hafiz Ramadhan',
  'Intan Nurhaliza',
  'Joko Prasetyo',
  'Kartika Sari',
  'Lukman Hakim',
  'Maya Puspita',
  'Naufal Hidayat',
  'Olivia Maharani',
  'Putra Wijaya',
  'Qori Amalia',
  'Rizky Firmansyah',
] as const

const MAIN_WEEK_SPECS = [
  { code: 'I', startOffset: -30, endOffset: -25, luringOffset: -25 },
  { code: 'II', startOffset: -23, endOffset: -18, luringOffset: -18 },
  { code: 'III', startOffset: -16, endOffset: -11, luringOffset: -11 },
  { code: 'IV', startOffset: -9, endOffset: -4, luringOffset: -4 },
  { code: 'V', startOffset: -2, endOffset: 3, luringOffset: 3 },
  { code: 'VI', startOffset: 5, endOffset: 10, luringOffset: 10 },
  { code: 'VII', startOffset: 12, endOffset: 17, luringOffset: 17 },
  { code: 'UTS', startOffset: 19, endOffset: 24, luringOffset: 24 },
  { code: 'VIII', startOffset: 26, endOffset: 31, luringOffset: 31 },
  { code: 'UAS', startOffset: 33, endOffset: 38, luringOffset: 38 },
] as const

const SECOND_WEEK_SPECS = [
  { code: 'I', startOffset: -9, endOffset: -4, luringOffset: -4 },
  { code: 'II', startOffset: -2, endOffset: 3, luringOffset: 3 },
  { code: 'III', startOffset: 5, endOffset: 10, luringOffset: 10 },
] as const

const ARCHIVE_WEEK_SPECS = [
  { code: 'XIII', startOffset: -80, endOffset: -75, luringOffset: -75 },
  { code: 'UAS', startOffset: -73, endOffset: -68, luringOffset: -68 },
] as const

function shiftDate(base: Date, dayOffset: number): Date {
  const copy = new Date(base.getFullYear(), base.getMonth(), base.getDate())
  copy.setDate(copy.getDate() + dayOffset)
  return copy
}

function toIsoDate(base: Date, dayOffset: number): string {
  const date = shiftDate(base, dayOffset)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function toIndonesianDayLabel(base: Date, dayOffset: number): string {
  const date = shiftDate(base, dayOffset)
  return `${date.getDate()} ${INDONESIAN_MONTHS[date.getMonth()]} ${date.getFullYear()}`
}

function pickAttendanceStatus(sessionIndex: number, studentIndex: number): AttendanceStatus {
  const score = (sessionIndex * 7 + studentIndex * 5) % 20
  if (score === 0) return 'absent'
  if (score === 1 || score === 2) return 'sick'
  if (score === 3 || score === 4) return 'permit'
  return 'present'
}

function buildAttendanceNote(status: AttendanceStatus, studentIndex: number): string | null {
  if (status === 'permit') return studentIndex % 2 === 0 ? 'Izin urusan keluarga' : 'Izin kegiatan kampus'
  if (status === 'sick') return 'Surat dokter terlampir'
  if (status === 'absent') return 'Tanpa keterangan'
  return null
}

async function seedDemoSemestersAndClasses(db: AppDatabase, baseDate: Date): Promise<void> {
  for (const sem of DEMO_SEMESTERS) {
    await db
      .insert(semesters)
      .values({
        id: sem.id,
        code: sem.code,
        name: sem.name,
        startDate: toIsoDate(baseDate, sem.startOffset),
        endDate: toIsoDate(baseDate, sem.endOffset),
        isActive: sem.isActive,
      })
      .onConflictDoNothing()
  }

  for (const cls of DEMO_CLASSES) {
    await db.insert(classes).values(cls).onConflictDoNothing()
  }
}

async function seedDemoLecturersAndCourses(db: AppDatabase): Promise<void> {
  for (const lec of DEMO_LECTURERS) {
    await db.insert(lecturers).values(lec).onConflictDoNothing()
  }

  for (const course of DEMO_COURSES) {
    await db.insert(courses).values(course).onConflictDoNothing()
  }
}

async function seedWeekGroup(
  db: AppDatabase,
  classId: string,
  specs: ReadonlyArray<{ code: string; startOffset: number; endOffset: number; luringOffset: number }>,
  courseIds: string[],
  baseDate: Date,
): Promise<{ weeks: number; items: number }> {
  let itemCount = 0

  for (let w = 0; w < specs.length; w++) {
    const spec = specs[w]!
    const weekId = `demo-wk-${classId.slice(DEMO_PREFIX.length)}-${spec.code.toLowerCase()}`
    await db
      .insert(scheduleWeeks)
      .values({
        id: weekId,
        classId,
        weekCode: spec.code,
        sortOrder: getPekanSortOrder(spec.code),
        label: getPekanLabel(spec.code),
        daringStartDate: toIsoDate(baseDate, spec.startOffset),
        daringEndDate: toIsoDate(baseDate, spec.endOffset),
        luringDate: toIndonesianDayLabel(baseDate, spec.luringOffset),
      })
      .onConflictDoNothing()

    const meetingBase = w + 1
    const daringCount = Math.min(3, courseIds.length)
    const luringCount = Math.min(3, Math.max(0, courseIds.length - daringCount))

    for (let i = 0; i < daringCount; i++) {
      const courseId = courseIds[(w + i) % courseIds.length]!
      const meetings = spec.code === 'UTS' || spec.code === 'UAS' ? [meetingBase] : [meetingBase, meetingBase + 1]
      await db
        .insert(scheduleItems)
        .values({
          id: `${weekId}-daring-${i}`,
          weekId,
          courseId,
          mode: 'daring',
          meetingsJson: JSON.stringify(meetings),
          timeOverride: null,
        })
        .onConflictDoNothing()
      itemCount += 1
    }

    for (let i = 0; i < luringCount; i++) {
      const courseId = courseIds[(w + daringCount + i) % courseIds.length]!
      const timeOverride = i === 0 ? '08.00 - 09.40' : null
      await db
        .insert(scheduleItems)
        .values({
          id: `${weekId}-luring-${i}`,
          weekId,
          courseId,
          mode: 'luring',
          meetingsJson: JSON.stringify([meetingBase]),
          timeOverride,
        })
        .onConflictDoNothing()
      itemCount += 1
    }
  }

  return { weeks: specs.length, items: itemCount }
}

async function seedDemoSchedules(
  db: AppDatabase,
  baseDate: Date,
): Promise<{ weeks: number; items: number }> {
  const mainCourseIds = DEMO_COURSES.filter((c) => c.classId === MAIN_CLASS_ID).map((c) => c.id)
  const secCourseIds = DEMO_COURSES.filter((c) => c.classId === SECOND_CLASS_ID).map((c) => c.id)
  const arcCourseIds = DEMO_COURSES.filter((c) => c.classId === ARCHIVE_CLASS_ID).map((c) => c.id)

  const main = await seedWeekGroup(db, MAIN_CLASS_ID, MAIN_WEEK_SPECS, mainCourseIds, baseDate)
  const sec = await seedWeekGroup(db, SECOND_CLASS_ID, SECOND_WEEK_SPECS, secCourseIds, baseDate)
  const arc = await seedWeekGroup(db, ARCHIVE_CLASS_ID, ARCHIVE_WEEK_SPECS, arcCourseIds, baseDate)

  return {
    weeks: main.weeks + sec.weeks + arc.weeks,
    items: main.items + sec.items + arc.items,
  }
}

async function seedDemoUsersAndMembers(
  db: AppDatabase,
): Promise<{ userCount: number; memberCount: number; mainStudentIds: string[] }> {
  const passwordHash = await hashPassword(DEMO_DEFAULT_PASSWORD)
  let userCount = 0
  let memberCount = 0

  const pengurusAccounts = [
    { id: 'demo-usr-pengurus-1', username: 'pengurus_demo', fullName: 'Rama Aditya (Pengurus Demo)', phone: '081300010001' },
    { id: 'demo-usr-pengurus-2', username: 'sekretaris_demo', fullName: 'Salsa Bila (Sekretaris Demo)', phone: '081300010002' },
  ]

  for (const acc of pengurusAccounts) {
    await db
      .insert(users)
      .values({
        id: acc.id,
        username: acc.username,
        passwordHash,
        fullName: acc.fullName,
        phone: acc.phone,
        role: 'pengurus',
      })
      .onConflictDoNothing()
    userCount += 1

    await db
      .insert(classMembers)
      .values({
        id: `demo-mem-main-${acc.id.slice(DEMO_PREFIX.length)}`,
        classId: MAIN_CLASS_ID,
        userId: acc.id,
        memberRole: 'pengurus',
        isGuest: false,
      })
      .onConflictDoNothing()
    memberCount += 1
  }

  const mainStudentIds: string[] = []
  for (let i = 0; i < DEMO_STUDENT_NAMES.length; i++) {
    const num = String(i + 1).padStart(3, '0')
    const nim = `241011700${num}`
    const userId = `demo-usr-stu-${num}`
    const isGuest = i >= DEMO_STUDENT_NAMES.length - 2
    mainStudentIds.push(userId)

    await db
      .insert(users)
      .values({
        id: userId,
        username: nim,
        passwordHash,
        fullName: DEMO_STUDENT_NAMES[i]!,
        nim,
        phone: `08560001${String(1000 + i)}`,
        role: 'student',
      })
      .onConflictDoNothing()
    userCount += 1

    await db
      .insert(classMembers)
      .values({
        id: `demo-mem-main-stu-${num}`,
        classId: MAIN_CLASS_ID,
        userId,
        memberRole: 'student',
        isGuest,
        guestCourseIds: isGuest ? JSON.stringify(['demo-crs-main-1', 'demo-crs-main-2']) : null,
      })
      .onConflictDoNothing()
    memberCount += 1

    if (i < 6) {
      await db
        .insert(classMembers)
        .values({
          id: `demo-mem-sec-stu-${num}`,
          classId: SECOND_CLASS_ID,
          userId,
          memberRole: 'student',
          isGuest: false,
        })
        .onConflictDoNothing()
      memberCount += 1
    }

    if (i < 4) {
      await db
        .insert(classMembers)
        .values({
          id: `demo-mem-arc-stu-${num}`,
          classId: ARCHIVE_CLASS_ID,
          userId,
          memberRole: 'student',
          isGuest: false,
        })
        .onConflictDoNothing()
      memberCount += 1
    }
  }

  return { userCount, memberCount, mainStudentIds }
}

async function seedDemoAgendas(db: AppDatabase, baseDate: Date): Promise<number> {
  const existing = await db
    .select({ id: agendas.id })
    .from(agendas)
    .where(like(agendas.classId, `${DEMO_PREFIX}%`))
    .limit(1)
  if (existing.length > 0) return 0

  const entries = [
    { classId: MAIN_CLASS_ID, courseId: 'demo-crs-main-1', courseNameSnapshot: 'Arsitektur & Pemrograman Web', weekCode: 'II', meetingNo: 3, title: 'Setup Repository Nuxt 4 & TypeScript', description: 'Buat struktur folder Clean Architecture dan kirim link GitHub.', deadlineType: 'date_only' as const, dayOffset: -19, deadlineTime: null, isCompleted: true },
    { classId: MAIN_CLASS_ID, courseId: 'demo-crs-main-2', courseNameSnapshot: 'Basis Data Lanjut', weekCode: 'III', meetingNo: 5, title: 'Normalisasi Skema ERD Transaksi', description: 'Dokumentasikan 3NF beserta diagram relasi dalam PDF.', deadlineType: 'datetime' as const, dayOffset: -12, deadlineTime: '23:59', isCompleted: true },
    { classId: MAIN_CLASS_ID, courseId: 'demo-crs-main-3', courseNameSnapshot: 'Analitika Data & Statistika', weekCode: 'IV', meetingNo: 7, title: 'Eksplorasi Dataset Penjualan Q1', description: 'Hitung mean, median, standar deviasi, dan visualisasi boxplot.', deadlineType: 'date_only' as const, dayOffset: -5, deadlineTime: null, isCompleted: true },
    { classId: MAIN_CLASS_ID, courseId: 'demo-crs-main-4', courseNameSnapshot: 'Keamanan Informasi', weekCode: 'IV', meetingNo: 8, title: 'Audit Header Keamanan HTTP', description: 'Evaluasi CSP, X-Frame-Options, dan Referrer-Policy pada situs contoh.', deadlineType: 'week_only' as const, dayOffset: null, deadlineTime: null, isCompleted: true },
    { classId: MAIN_CLASS_ID, courseId: 'demo-crs-main-1', courseNameSnapshot: 'Arsitektur & Pemrograman Web', weekCode: 'V', meetingNo: 9, title: 'Implementasi Middleware Autentikasi JWT', description: 'Gunakan HTTP-only cookie dan proteksi CSRF dasar pada endpoint API.', deadlineType: 'datetime' as const, dayOffset: 0, deadlineTime: '23:59', isCompleted: false },
    { classId: MAIN_CLASS_ID, courseId: 'demo-crs-main-2', courseNameSnapshot: 'Basis Data Lanjut', weekCode: 'V', meetingNo: 10, title: 'Optimasi Query Index Composite', description: 'Bandingkan waktu eksekusi EXPLAIN QUERY PLAN sebelum dan sesudah indeks.', deadlineType: 'datetime' as const, dayOffset: 1, deadlineTime: '20:00', isCompleted: false },
    { classId: MAIN_CLASS_ID, courseId: 'demo-crs-main-5', courseNameSnapshot: 'Manajemen Proyek Sistem Informasi', weekCode: 'V', meetingNo: 9, title: 'Draft WBS & Risk Register Sprint 2', description: 'Diskusikan pembagian peran per kelompok sebelum pertemuan tatap muka.', deadlineType: 'date_only' as const, dayOffset: 3, deadlineTime: null, isCompleted: false },
    { classId: MAIN_CLASS_ID, courseId: 'demo-crs-main-6', courseNameSnapshot: 'Pemrograman Mobile (Flutter)', weekCode: 'VI', meetingNo: 11, title: 'Integrasi Local Cache Offline-First', description: 'Simpan state presensi di penyimpanan lokal dengan indikator sinkronisasi.', deadlineType: 'datetime' as const, dayOffset: 6, deadlineTime: '18:00', isCompleted: false },
    { classId: MAIN_CLASS_ID, courseId: 'demo-crs-main-7', courseNameSnapshot: 'Sistem Informasi Enterprise (ERP)', weekCode: 'VI', meetingNo: 12, title: 'Studi Kasus Integrasi Modul Inventori', description: 'Ringkas alur pengadaan barang sampai jurnal akuntansi otomatis.', deadlineType: 'week_only' as const, dayOffset: null, deadlineTime: null, isCompleted: false },
    { classId: MAIN_CLASS_ID, courseId: 'demo-crs-main-8', courseNameSnapshot: 'Rekayasa Perangkat Lunak', weekCode: 'VII', meetingNo: 13, title: 'Review Dokumen SRS & Test Plan', description: 'Pastikan setiap kebutuhan fungsional punya skenario uji.', deadlineType: 'date_only' as const, dayOffset: 13, deadlineTime: null, isCompleted: false },
    { classId: MAIN_CLASS_ID, courseId: 'demo-crs-main-3', courseNameSnapshot: 'Analitika Data & Statistika', weekCode: 'VII', meetingNo: 14, title: 'Kuis Regresi Linear Berganda', description: 'Kerjakan melalui LMS Mentari sebelum jadwal perkuliahan Sabtu.', deadlineType: 'datetime' as const, dayOffset: 16, deadlineTime: '21:00', isCompleted: false },
    { classId: MAIN_CLASS_ID, courseId: 'demo-crs-main-4', courseNameSnapshot: 'Keamanan Informasi', weekCode: 'UTS', meetingNo: 1, title: 'Presentasi Simulasi Threat Modeling', description: 'Gunakan metode STRIDE untuk memetakan risiko aplikasi web kampus.', deadlineType: 'datetime' as const, dayOffset: 22, deadlineTime: '13:30', isCompleted: false },
    { classId: MAIN_CLASS_ID, courseId: 'demo-crs-main-6', courseNameSnapshot: 'Pemrograman Mobile (Flutter)', weekCode: 'VIII', meetingNo: 15, title: 'Demo Prototipe UI Responsif', description: 'Presentasikan tampilan mobile dan tablet di laboratorium.', deadlineType: 'date_only' as const, dayOffset: 29, deadlineTime: null, isCompleted: false },
    { classId: MAIN_CLASS_ID, courseId: 'demo-crs-main-7', courseNameSnapshot: 'Sistem Informasi Enterprise (ERP)', weekCode: 'UAS', meetingNo: 1, title: 'Pengumpulan Laporan Akhir Implementasi', description: 'Unggah laporan final dan lampiran dashboard KPI.', deadlineType: 'datetime' as const, dayOffset: 37, deadlineTime: '23:59', isCompleted: false },
    // 04SIFE004
    { classId: SECOND_CLASS_ID, courseId: 'demo-crs-sec-1', courseNameSnapshot: 'Arsitektur & Pemrograman Web', weekCode: 'II', meetingNo: 3, title: 'Latihan Routing & Validasi Zod', description: 'Buat form input dengan validasi sisi klien dan server.', deadlineType: 'datetime' as const, dayOffset: 2, deadlineTime: '23:59', isCompleted: false },
    { classId: SECOND_CLASS_ID, courseId: 'demo-crs-sec-2', courseNameSnapshot: 'Basis Data Lanjut', weekCode: 'II', meetingNo: 4, title: 'Trigger & Audit Log Perubahan Data', description: 'Terapkan pencatatan otomatis pada tabel transaksi.', deadlineType: 'date_only' as const, dayOffset: 4, deadlineTime: null, isCompleted: false },
    { classId: SECOND_CLASS_ID, courseId: 'demo-crs-sec-3', courseNameSnapshot: 'Keamanan Informasi', weekCode: 'III', meetingNo: 5, title: 'Analisis OWASP Top 10', description: 'Buat ringkasan mitigasi SQL injection dan XSS.', deadlineType: 'week_only' as const, dayOffset: null, deadlineTime: null, isCompleted: false },
    { classId: SECOND_CLASS_ID, courseId: 'demo-crs-sec-4', courseNameSnapshot: 'Manajemen Proyek Sistem Informasi', weekCode: 'I', meetingNo: 2, title: 'Project Charter Kelompok', description: 'Sudah dikumpulkan melalui portal kelas.', deadlineType: 'date_only' as const, dayOffset: -6, deadlineTime: null, isCompleted: true },
    // Archive class
    { classId: ARCHIVE_CLASS_ID, courseId: 'demo-crs-arc-1', courseNameSnapshot: 'Pemrograman Berorientasi Obyek', weekCode: 'UAS', meetingNo: 14, title: 'Final Project Aplikasi Kasir', description: 'Arsip tugas akhir semester ganjil.', deadlineType: 'date_only' as const, dayOffset: -69, deadlineTime: null, isCompleted: true },
    { classId: ARCHIVE_CLASS_ID, courseId: 'demo-crs-arc-3', courseNameSnapshot: 'Sistem Basis Data', weekCode: 'XIII', meetingNo: 13, title: 'Laporan Praktikum SQL Join', description: 'Arsip laporan praktikum semester ganjil.', deadlineType: 'week_only' as const, dayOffset: null, deadlineTime: null, isCompleted: true },
  ]

  for (const item of entries) {
    await db.insert(agendas).values({
      classId: item.classId,
      courseId: item.courseId,
      courseNameSnapshot: item.courseNameSnapshot,
      weekCode: item.weekCode,
      meetingNo: item.meetingNo,
      title: item.title,
      description: item.description,
      deadlineType: item.deadlineType,
      deadlineDate: item.dayOffset === null ? null : toIsoDate(baseDate, item.dayOffset),
      deadlineTime: item.deadlineTime,
      isCompleted: item.isCompleted,
      createdById: 'demo-usr-pengurus-1',
    })
  }

  return entries.length
}

async function seedDemoCalendar(db: AppDatabase, baseDate: Date): Promise<number> {
  const existing = await db
    .select({ id: academicCalendar.id })
    .from(academicCalendar)
    .where(like(academicCalendar.semesterId, `${DEMO_PREFIX}%`))
    .limit(1)
  if (existing.length > 0) return 0

  const entries = [
    { semesterId: MAIN_SEMESTER_ID, classId: null, title: 'Kuliah Perdana Semester Genap', category: 'kampus' as const, startOffset: -30, endOffset: null, color: '#10b981', description: 'Awal kegiatan perkuliahan daring dan tatap muka.' },
    { semesterId: MAIN_SEMESTER_ID, classId: MAIN_CLASS_ID, title: 'Koordinasi Awal Pengurus Kelas', category: 'event' as const, startOffset: -24, endOffset: null, color: '#3b82f6', description: 'Pembahasan jadwal piket presensi dan pembagian kelompok.' },
    { semesterId: MAIN_SEMESTER_ID, classId: null, title: 'Libur Nasional Simulasi', category: 'nasional' as const, startOffset: -18, endOffset: null, color: '#ef4444', description: 'Contoh penanda hari libur nasional.' },
    { semesterId: MAIN_SEMESTER_ID, classId: null, title: 'Workshop Riset Prodi SI', category: 'prodi' as const, startOffset: -14, endOffset: -12, color: '#8b5cf6', description: 'Pelatihan penulisan artikel ilmiah dan metodologi penelitian.' },
    { semesterId: MAIN_SEMESTER_ID, classId: MAIN_CLASS_ID, title: 'Klinik Tugas Pemrograman Web', category: 'event' as const, startOffset: -8, endOffset: null, color: '#3b82f6', description: 'Sesi review kode bersama asisten laboratorium.' },
    { semesterId: MAIN_SEMESTER_ID, classId: null, title: 'Batas Akhir Pengisian KRS Revisi', category: 'kampus' as const, startOffset: -6, endOffset: null, color: '#10b981', description: 'Pastikan seluruh mata kuliah sudah terverifikasi.' },
    { semesterId: MAIN_SEMESTER_ID, classId: MAIN_CLASS_ID, title: 'Sesi Mentoring Basis Data Lanjut', category: 'event' as const, startOffset: -3, endOffset: null, color: '#3b82f6', description: 'Latihan query tuning dan strategi indexing.' },
    { semesterId: MAIN_SEMESTER_ID, classId: null, title: 'Seminar Nasional Teknologi Informasi', category: 'prodi' as const, startOffset: -1, endOffset: 1, color: '#8b5cf6', description: 'Seminar hybrid dengan pembicara industri dan akademisi.' },
    { semesterId: MAIN_SEMESTER_ID, classId: MAIN_CLASS_ID, title: 'Checkpoint Proyek Kelas (Hari Ini)', category: 'event' as const, startOffset: 0, endOffset: null, color: '#3b82f6', description: 'Evaluasi progres mingguan bersama pengurus kelas.' },
    { semesterId: MAIN_SEMESTER_ID, classId: null, title: 'Cuti Bersama Simulasi', category: 'nasional' as const, startOffset: 2, endOffset: null, color: '#ef4444', description: 'Perkuliahan tatap muka disesuaikan dengan pengumuman kampus.' },
    { semesterId: MAIN_SEMESTER_ID, classId: null, title: 'Batas Pembayaran Tahap UTS', category: 'kampus' as const, startOffset: 4, endOffset: null, color: '#10b981', description: 'Syarat cetak kartu ujian tengah semester.' },
    { semesterId: MAIN_SEMESTER_ID, classId: MAIN_CLASS_ID, title: 'Simulasi Presentasi RPL', category: 'event' as const, startOffset: 7, endOffset: null, color: '#3b82f6', description: 'Gladi bersih demo perangkat lunak per kelompok.' },
    { semesterId: MAIN_SEMESTER_ID, classId: null, title: 'Pelatihan Sertifikasi Cloud Prodi', category: 'prodi' as const, startOffset: 9, endOffset: 11, color: '#8b5cf6', description: 'Bootcamp tiga hari khusus mahasiswa semester 4.' },
    { semesterId: MAIN_SEMESTER_ID, classId: null, title: 'Hari Besar Nasional Simulasi', category: 'nasional' as const, startOffset: 13, endOffset: null, color: '#ef4444', description: 'Tidak ada perkuliahan tatap muka.' },
    { semesterId: MAIN_SEMESTER_ID, classId: SECOND_CLASS_ID, title: 'Diskusi Kelompok 04SIFE004', category: 'event' as const, startOffset: 5, endOffset: null, color: '#3b82f6', description: 'Event khusus kelas 04SIFE004 untuk uji filter kelas.' },
    { semesterId: MAIN_SEMESTER_ID, classId: null, title: 'Masa Tenang Persiapan UTS', category: 'kampus' as const, startOffset: 16, endOffset: 18, color: '#10b981', description: 'Konsultasi materi dan review forum LMS Mentari.' },
    { semesterId: MAIN_SEMESTER_ID, classId: null, title: 'Pekan Ujian Tengah Semester (UTS)', category: 'kampus' as const, startOffset: 19, endOffset: 25, color: '#10b981', description: 'Ujian daring dan tatap muka sesuai jadwal resmi.' },
    { semesterId: MAIN_SEMESTER_ID, classId: null, title: 'Evaluasi Tengah Semester Prodi', category: 'prodi' as const, startOffset: 27, endOffset: null, color: '#8b5cf6', description: 'Rapat evaluasi akademik dengan perwakilan kelas.' },
    { semesterId: MAIN_SEMESTER_ID, classId: MAIN_CLASS_ID, title: 'Sharing Session Alumni SI', category: 'event' as const, startOffset: 30, endOffset: null, color: '#3b82f6', description: 'Pengalaman magang dan persiapan karier di bidang data & web.' },
    { semesterId: MAIN_SEMESTER_ID, classId: null, title: 'Pekan Ujian Akhir Semester (UAS)', category: 'kampus' as const, startOffset: 33, endOffset: 39, color: '#10b981', description: 'Pelaksanaan ujian akhir semester genap.' },
    { semesterId: ARCHIVE_SEMESTER_ID, classId: null, title: 'Arsip UAS Semester Ganjil', category: 'kampus' as const, startOffset: -73, endOffset: -67, color: '#10b981', description: 'Data arsip untuk menguji perpindahan semester.' },
    { semesterId: ARCHIVE_SEMESTER_ID, classId: null, title: 'Arsip Seminar Prodi Ganjil', category: 'prodi' as const, startOffset: -78, endOffset: null, color: '#8b5cf6', description: 'Contoh event pada semester arsip.' },
  ]

  for (const ev of entries) {
    await db.insert(academicCalendar).values({
      semesterId: ev.semesterId,
      classId: ev.classId,
      title: ev.title,
      category: ev.category,
      startDate: toIsoDate(baseDate, ev.startOffset),
      endDate: ev.endOffset === null ? null : toIsoDate(baseDate, ev.endOffset),
      color: ev.color,
      description: ev.description,
    })
  }

  return entries.length
}

async function seedDemoAttendance(
  db: AppDatabase,
  studentIds: string[],
  baseDate: Date,
): Promise<{ sessions: number; records: number }> {
  const sessionSpecs = [
    { id: 'demo-sess-01', courseId: 'demo-crs-main-1', dayOffset: -28, meetingNo: 1, note: 'Pengenalan Nuxt & Arsitektur' },
    { id: 'demo-sess-02', courseId: 'demo-crs-main-2', dayOffset: -25, meetingNo: 1, note: 'Review Relasi & Normalisasi' },
    { id: 'demo-sess-03', courseId: 'demo-crs-main-3', dayOffset: -21, meetingNo: 2, note: 'Statistika Deskriptif' },
    { id: 'demo-sess-04', courseId: 'demo-crs-main-4', dayOffset: -18, meetingNo: 2, note: 'Dasar Kriptografi Simetris' },
    { id: 'demo-sess-05', courseId: 'demo-crs-main-1', dayOffset: -14, meetingNo: 3, note: 'Composable & State Management' },
    { id: 'demo-sess-06', courseId: 'demo-crs-main-2', dayOffset: -11, meetingNo: 3, note: 'Indexing & Query Planning' },
    { id: 'demo-sess-07', courseId: 'demo-crs-main-5', dayOffset: -7, meetingNo: 4, note: 'Scope & WBS' },
    { id: 'demo-sess-08', courseId: 'demo-crs-main-6', dayOffset: -4, meetingNo: 4, note: 'Navigasi & State Flutter' },
    { id: 'demo-sess-09', courseId: 'demo-crs-main-7', dayOffset: -1, meetingNo: 5, note: 'Proses Bisnis Procure-to-Pay' },
    { id: 'demo-sess-10', courseId: 'demo-crs-main-8', dayOffset: 0, meetingNo: 5, note: 'Review SRS & User Stories' },
  ]

  let recordCount = 0
  const baseMs = baseDate.getTime()

  for (let s = 0; s < sessionSpecs.length; s++) {
    const spec = sessionSpecs[s]!
    await db
      .insert(attendanceSessions)
      .values({
        id: spec.id,
        classId: MAIN_CLASS_ID,
        courseId: spec.courseId,
        date: toIsoDate(baseDate, spec.dayOffset),
        meetingNo: spec.meetingNo,
        note: spec.note,
        createdById: 'demo-usr-pengurus-1',
        updatedAt: baseMs + spec.dayOffset * 86_400_000,
      })
      .onConflictDoNothing()

    for (let u = 0; u < studentIds.length; u++) {
      const status = pickAttendanceStatus(s, u)
      await db
        .insert(attendanceRecords)
        .values({
          sessionId: spec.id,
          userId: studentIds[u]!,
          status,
          note: buildAttendanceNote(status, u),
        })
        .onConflictDoNothing()
      recordCount += 1
    }
  }

  return { sessions: sessionSpecs.length, records: recordCount }
}

export async function seedDemoData(
  db: AppDatabase,
  options?: { referenceDate?: Date },
): Promise<DemoSeedSummary> {
  const baseDate = options?.referenceDate ?? new Date()

  await seedDemoSemestersAndClasses(db, baseDate)
  await seedDemoLecturersAndCourses(db)
  const scheduleResult = await seedDemoSchedules(db, baseDate)
  const userResult = await seedDemoUsersAndMembers(db)
  const agendaCount = await seedDemoAgendas(db, baseDate)
  const calendarCount = await seedDemoCalendar(db, baseDate)
  const attendanceResult = await seedDemoAttendance(db, userResult.mainStudentIds, baseDate)

  return {
    semesters: DEMO_SEMESTERS.length,
    classes: DEMO_CLASSES.length,
    lecturers: DEMO_LECTURERS.length,
    courses: DEMO_COURSES.length,
    scheduleWeeks: scheduleResult.weeks,
    scheduleItems: scheduleResult.items,
    agendas: agendaCount,
    calendarEvents: calendarCount,
    users: userResult.userCount,
    classMembers: userResult.memberCount,
    attendanceSessions: attendanceResult.sessions,
    attendanceRecords: attendanceResult.records,
  }
}

export async function cleanDemoData(db: AppDatabase): Promise<DemoCleanSummary> {
  const pattern = `${DEMO_PREFIX}%`

  const removedAttendanceRecords = await db
    .delete(attendanceRecords)
    .where(like(attendanceRecords.sessionId, pattern))
    .returning({ id: attendanceRecords.id })

  const removedAttendanceSessions = await db
    .delete(attendanceSessions)
    .where(like(attendanceSessions.id, pattern))
    .returning({ id: attendanceSessions.id })

  const removedAgendas = await db
    .delete(agendas)
    .where(like(agendas.classId, pattern))
    .returning({ id: agendas.id })

  const removedCalendar = await db
    .delete(academicCalendar)
    .where(like(academicCalendar.semesterId, pattern))
    .returning({ id: academicCalendar.id })

  const removedScheduleItems = await db
    .delete(scheduleItems)
    .where(like(scheduleItems.id, pattern))
    .returning({ id: scheduleItems.id })

  const removedScheduleWeeks = await db
    .delete(scheduleWeeks)
    .where(like(scheduleWeeks.id, pattern))
    .returning({ id: scheduleWeeks.id })

  const removedMembers = await db
    .delete(classMembers)
    .where(like(classMembers.id, pattern))
    .returning({ id: classMembers.id })

  const removedCourses = await db
    .delete(courses)
    .where(like(courses.id, pattern))
    .returning({ id: courses.id })

  const removedClasses = await db
    .delete(classes)
    .where(like(classes.id, pattern))
    .returning({ id: classes.id })

  const removedSemesters = await db
    .delete(semesters)
    .where(like(semesters.id, pattern))
    .returning({ id: semesters.id })

  const removedLecturers = await db
    .delete(lecturers)
    .where(like(lecturers.id, pattern))
    .returning({ id: lecturers.id })

  const removedUsers = await db
    .delete(users)
    .where(like(users.id, pattern))
    .returning({ id: users.id })

  return {
    semesters: removedSemesters.length,
    classes: removedClasses.length,
    lecturers: removedLecturers.length,
    courses: removedCourses.length,
    scheduleWeeks: removedScheduleWeeks.length,
    scheduleItems: removedScheduleItems.length,
    agendas: removedAgendas.length,
    calendarEvents: removedCalendar.length,
    users: removedUsers.length,
    classMembers: removedMembers.length,
    attendanceSessions: removedAttendanceSessions.length,
    attendanceRecords: removedAttendanceRecords.length,
  }
}
