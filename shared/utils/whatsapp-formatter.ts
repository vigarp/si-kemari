import type { AttendanceStatus } from '../types/domain'

export type WhatsAppReportMode = 'absent_only' | 'present_only' | 'all'

export interface ReportStudent {
  id: string
  nim: string
  fullName: string
  isGuest?: boolean
}

export interface ReportCourse {
  name: string
  code?: string | null
  className?: string | null
  lecturer?: string | null
  timeSlot?: string | null
}

export interface WhatsAppReportOptions {
  course?: ReportCourse | null
  date: string
  meetingNo?: number | null
  customHeaderNote?: string
  students: ReportStudent[]
  records: Record<string, AttendanceStatus>
  mode?: WhatsAppReportMode
  includeNim?: boolean
  includeGuestBadge?: boolean
}

interface GroupedStudents {
  present: ReportStudent[]
  permit: ReportStudent[]
  sick: ReportStudent[]
  absent: ReportStudent[]
}

export function formatIndonesianDate(dateStr: string | null | undefined): string {
  if (!dateStr) return ''
  const parts = dateStr.split('-').map(Number)
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return ''
  const date = new Date(parts[0]!, parts[1]! - 1, parts[2]!)
  return date.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function formatStudentItem(
  student: ReportStudent,
  includeNim: boolean,
  includeGuestBadge: boolean,
): string {
  const base = includeNim && student.nim ? `${student.nim} - ${student.fullName}` : student.fullName
  return includeGuestBadge && student.isGuest ? `${base} *(Revisi)*` : base
}

function buildHeaderLines(opts: WhatsAppReportOptions): string[] {
  const lines = ['*LAPORAN PRESENSI KELAS*']
  const { course, date, meetingNo, customHeaderNote } = opts

  if (course) {
    const title = [course.name, course.code].filter(Boolean).join(' ')
    if (title) lines.push(title)
    if (course.className) lines.push(course.className)
    if (course.lecturer) lines.push(course.lecturer)
  }

  const meetingSuffix = meetingNo ? ` (Pertemuan ${meetingNo})` : ''
  const dateLine = `${formatIndonesianDate(date)}${meetingSuffix}`.trim()
  if (dateLine) lines.push(dateLine)
  if (course?.timeSlot) lines.push(course.timeSlot)
  if (customHeaderNote?.trim()) lines.push(`Catatan: ${customHeaderNote.trim()}`)
  lines.push('')
  return lines
}

function groupStudents(
  students: ReportStudent[],
  records: Record<string, AttendanceStatus>,
): GroupedStudents {
  const groups: GroupedStudents = { present: [], permit: [], sick: [], absent: [] }
  for (const student of students) {
    const status: AttendanceStatus = records[student.id] ?? 'present'
    groups[status].push(student)
  }
  return groups
}

function buildCategoryLines(
  title: string,
  items: ReportStudent[],
  formatFn: (s: ReportStudent) => string,
): string[] {
  if (items.length === 0) return []
  return ['', title, ...items.map((s, idx) => `${idx + 1}. ${formatFn(s)}`)]
}

function buildBodyLines(
  mode: WhatsAppReportMode,
  groups: GroupedStudents,
  total: number,
  formatFn: (s: ReportStudent) => string,
): string[] {
  if (mode === 'present_only') {
    if (groups.present.length === 0) {
      return ['*DAFTAR HADIR (0 orang):*', 'Tidak ada mahasiswa hadir']
    }
    return [
      `*DAFTAR HADIR (${groups.present.length} orang):*`,
      ...groups.present.map((s, idx) => `${idx + 1}. ${formatFn(s)}`),
    ]
  }

  if (mode === 'all') {
    const presentLines =
      groups.present.length === 0
        ? ['- Nihil']
        : groups.present.map((s, idx) => `${idx + 1}. ${formatFn(s)}`)
    return [
      `*REKAP LENGKAP PRESENSI (${total} Mahasiswa):*`,
      '',
      `*1. HADIR (${groups.present.length}):*`,
      ...presentLines,
      ...buildCategoryLines(`*2. IZIN (${groups.permit.length}):*`, groups.permit, formatFn),
      ...buildCategoryLines(`*3. SAKIT (${groups.sick.length}):*`, groups.sick, formatFn),
      ...buildCategoryLines(
        `*4. ALPA / TANPA KETERANGAN (${groups.absent.length}):*`,
        groups.absent,
        formatFn,
      ),
    ]
  }

  const notPresentCount = groups.permit.length + groups.sick.length + groups.absent.length
  if (notPresentCount === 0) {
    return ['*DAFTAR TIDAK MASUK (0 orang):*', 'Nihil (Semua mahasiswa hadir)']
  }
  return [
    `*DAFTAR TIDAK MASUK (${notPresentCount} orang):*`,
    ...buildCategoryLines(`*Izin (${groups.permit.length}):*`, groups.permit, formatFn),
    ...buildCategoryLines(`*Sakit (${groups.sick.length}):*`, groups.sick, formatFn),
    ...buildCategoryLines(
      `*Tanpa Keterangan / Alpa (${groups.absent.length}):*`,
      groups.absent,
      formatFn,
    ),
  ]
}

function buildSummaryLines(total: number, groups: GroupedStudents): string[] {
  return [
    '',
    '---',
    '*Ringkasan Kehadiran:*',
    `• Total Mahasiswa : ${total}`,
    `• Hadir            : ${groups.present.length}`,
    `• Izin             : ${groups.permit.length}`,
    `• Sakit            : ${groups.sick.length}`,
    `• Alpa             : ${groups.absent.length}`,
  ]
}

export function formatWhatsAppReport(opts: WhatsAppReportOptions): string {
  const mode = opts.mode ?? 'absent_only'
  const includeNim = opts.includeNim ?? true
  const includeGuestBadge = opts.includeGuestBadge ?? true
  const formatFn = (s: ReportStudent) => formatStudentItem(s, includeNim, includeGuestBadge)
  const groups = groupStudents(opts.students, opts.records)

  return [
    ...buildHeaderLines(opts),
    ...buildBodyLines(mode, groups, opts.students.length, formatFn),
    ...buildSummaryLines(opts.students.length, groups),
  ].join('\n')
}
