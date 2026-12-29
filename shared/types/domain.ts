export type UserRole = 'superadmin' | 'pengurus' | 'student'

export type MemberRole = 'pengurus' | 'student'

export type AttendanceStatus = 'present' | 'permit' | 'sick' | 'absent'

export type DeadlineType = 'week_only' | 'date_only' | 'datetime'

export type CalendarCategory = 'event' | 'prodi' | 'kampus' | 'nasional'

export type ScheduleMode = 'daring' | 'luring'

export type WeekCode =
  | 'I'
  | 'II'
  | 'III'
  | 'IV'
  | 'V'
  | 'VI'
  | 'VII'
  | 'UTS'
  | 'VIII'
  | 'IX'
  | 'X'
  | 'XI'
  | 'XII'
  | 'XIII'
  | 'XIV'
  | 'UAS'

export type WeekStatus = 'past' | 'ongoing' | 'upcoming'

export interface Semester {
  id: string
  code: string
  name: string
  startDate: string | null
  endDate: string | null
  isActive: boolean
  createdAt: string
}

export interface ClassGroup {
  id: string
  code: string
  name: string
  programStudy: string
  semesterId: string
  isDefault: boolean
  createdAt: string
}

export interface UserProfile {
  id: string
  username: string
  fullName: string
  nim: string | null
  phone: string | null
  role: UserRole
  hasMentariToken: boolean
  mentariTokenUpdatedAt: string | null
}

export interface ClassMember {
  id: string
  classId: string
  userId: string
  memberRole: MemberRole
  isGuest: boolean
  guestCourseIds: string[]
  nim?: string | null
  fullName?: string
  phone?: string | null
}

export interface Lecturer {
  id: string
  name: string
  phone: string | null
  email: string | null
  note: string | null
}

export interface Course {
  id: string
  classId: string
  code: string | null
  name: string
  sks: number
  groupNo: number | null
  timeSlot: string | null
  room: string | null
  lecturerId: string | null
  lecturerName?: string | null
  sortOrder: number
}

export interface ScheduleItem {
  id: string
  weekId: string
  courseId: string
  mode: ScheduleMode
  meetings: number[]
  timeOverride: string | null
  courseName?: string
  courseCode?: string | null
  sks?: number
  lecturerName?: string | null
  timeSlot?: string | null
  room?: string | null
}

export interface ScheduleWeek {
  id: string
  classId: string
  weekCode: string
  sortOrder: number
  label: string
  daringStartDate: string | null
  daringEndDate: string | null
  luringDate: string | null
  items: ScheduleItem[]
}

export interface AgendaItem {
  id: number
  classId: string
  courseId: string | null
  courseNameSnapshot: string
  weekCode: string
  meetingNo: number | null
  title: string
  description: string | null
  deadlineType: DeadlineType
  deadlineDate: string | null
  deadlineTime: string | null
  isCompleted: boolean
  createdById: string | null
  createdAt: string
  updatedAt: string
}

export interface AttendanceSession {
  id: string
  classId: string
  courseId: string
  date: string
  meetingNo: number | null
  note: string | null
  updatedAt: number
  records: Record<string, AttendanceStatus>
}

export interface AttendanceRecord {
  id: number
  sessionId: string
  userId: string
  status: AttendanceStatus
  note: string | null
}

export interface AcademicCalendarEvent {
  id: number
  semesterId: string
  classId: string | null
  title: string
  category: CalendarCategory
  startDate: string
  endDate: string | null
  color: string
  description: string | null
}

export interface SessionJwtPayload {
  sub: string
  username: string
  fullName: string
  nim: string | null
  role: UserRole
  isAdmin: boolean
}

export interface UserMembership {
  classId: string
  classCode: string
  className: string
  semesterId: string
  semesterCode: string
  semesterName: string
  memberRole: MemberRole
  isGuest: boolean
}

export interface AcademicContext {
  semesters: Semester[]
  classes: ClassGroup[]
  defaultSemesterId: string | null
  defaultClassId: string | null
}
