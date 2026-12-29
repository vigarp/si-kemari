import { relations, sql } from 'drizzle-orm'
import {
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'

export const semesters = sqliteTable('semesters', {
  id: text('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  startDate: text('start_date'),
  endDate: text('end_date'),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
})

export const classes = sqliteTable(
  'classes',
  {
    id: text('id').primaryKey(),
    code: text('code').notNull().unique(),
    name: text('name').notNull(),
    programStudy: text('program_study').notNull().default('Sistem Informasi'),
    semesterId: text('semester_id')
      .notNull()
      .references(() => semesters.id, { onDelete: 'cascade' }),
    isDefault: integer('is_default', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index('classes_semester_idx').on(table.semesterId)],
)

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  username: text('username').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  fullName: text('full_name').notNull(),
  nim: text('nim').unique(),
  phone: text('phone'),
  role: text('role', { enum: ['superadmin', 'pengurus', 'student'] })
    .notNull()
    .default('student'),
  encryptedMentariToken: text('encrypted_mentari_token'),
  mentariTokenUpdatedAt: text('mentari_token_updated_at'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at').notNull().default(sql`CURRENT_TIMESTAMP`),
})

export const classMembers = sqliteTable(
  'class_members',
  {
    id: text('id').primaryKey(),
    classId: text('class_id')
      .notNull()
      .references(() => classes.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    memberRole: text('member_role', { enum: ['pengurus', 'student'] })
      .notNull()
      .default('student'),
    isGuest: integer('is_guest', { mode: 'boolean' }).notNull().default(false),
    guestCourseIds: text('guest_course_ids'),
    createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex('class_members_class_user_uidx').on(table.classId, table.userId),
    index('class_members_user_idx').on(table.userId),
  ],
)

export const lecturers = sqliteTable('lecturers', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  phone: text('phone'),
  email: text('email'),
  note: text('note'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
})

export const courses = sqliteTable(
  'courses',
  {
    id: text('id').primaryKey(),
    classId: text('class_id')
      .notNull()
      .references(() => classes.id, { onDelete: 'cascade' }),
    code: text('code'),
    name: text('name').notNull(),
    sks: integer('sks').notNull().default(2),
    groupNo: integer('group_no'),
    timeSlot: text('time_slot'),
    room: text('room'),
    lecturerId: text('lecturer_id').references(() => lecturers.id, {
      onDelete: 'set null',
    }),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index('courses_class_idx').on(table.classId)],
)

export const scheduleWeeks = sqliteTable(
  'schedule_weeks',
  {
    id: text('id').primaryKey(),
    classId: text('class_id')
      .notNull()
      .references(() => classes.id, { onDelete: 'cascade' }),
    weekCode: text('week_code').notNull(),
    sortOrder: real('sort_order').notNull(),
    label: text('label').notNull(),
    daringStartDate: text('daring_start_date'),
    daringEndDate: text('daring_end_date'),
    luringDate: text('luring_date'),
    createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex('schedule_weeks_class_week_uidx').on(table.classId, table.weekCode),
  ],
)

export const scheduleItems = sqliteTable(
  'schedule_items',
  {
    id: text('id').primaryKey(),
    weekId: text('week_id')
      .notNull()
      .references(() => scheduleWeeks.id, { onDelete: 'cascade' }),
    courseId: text('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    mode: text('mode', { enum: ['daring', 'luring'] }).notNull(),
    meetingsJson: text('meetings_json').notNull(),
    timeOverride: text('time_override'),
  },
  (table) => [index('schedule_items_week_idx').on(table.weekId)],
)

export const agendas = sqliteTable(
  'agendas',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    classId: text('class_id')
      .notNull()
      .references(() => classes.id, { onDelete: 'cascade' }),
    courseId: text('course_id').references(() => courses.id, {
      onDelete: 'set null',
    }),
    courseNameSnapshot: text('course_name_snapshot').notNull(),
    weekCode: text('week_code').notNull(),
    meetingNo: integer('meeting_no'),
    title: text('title').notNull(),
    description: text('description'),
    deadlineType: text('deadline_type', {
      enum: ['week_only', 'date_only', 'datetime'],
    })
      .notNull()
      .default('week_only'),
    deadlineDate: text('deadline_date'),
    deadlineTime: text('deadline_time'),
    isCompleted: integer('is_completed', { mode: 'boolean' })
      .notNull()
      .default(false),
    createdById: text('created_by_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text('updated_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index('agendas_class_week_idx').on(table.classId, table.weekCode)],
)

export const attendanceSessions = sqliteTable(
  'attendance_sessions',
  {
    id: text('id').primaryKey(),
    classId: text('class_id')
      .notNull()
      .references(() => classes.id, { onDelete: 'cascade' }),
    courseId: text('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    date: text('date').notNull(),
    meetingNo: integer('meeting_no'),
    note: text('note'),
    createdById: text('created_by_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    updatedAt: integer('updated_at').notNull(),
    createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index('attendance_sessions_class_date_idx').on(table.classId, table.date),
  ],
)

export const attendanceRecords = sqliteTable(
  'attendance_records',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    sessionId: text('session_id')
      .notNull()
      .references(() => attendanceSessions.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    status: text('status', {
      enum: ['present', 'permit', 'sick', 'absent'],
    }).notNull(),
    note: text('note'),
  },
  (table) => [
    uniqueIndex('attendance_records_session_user_uidx').on(
      table.sessionId,
      table.userId,
    ),
    index('attendance_records_user_idx').on(table.userId),
  ],
)

export const academicCalendar = sqliteTable(
  'academic_calendar',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    semesterId: text('semester_id')
      .notNull()
      .references(() => semesters.id, { onDelete: 'cascade' }),
    classId: text('class_id').references(() => classes.id, {
      onDelete: 'cascade',
    }),
    title: text('title').notNull(),
    category: text('category', {
      enum: ['event', 'prodi', 'kampus', 'nasional'],
    })
      .notNull()
      .default('event'),
    startDate: text('start_date').notNull(),
    endDate: text('end_date'),
    color: text('color').notNull().default('#3b82f6'),
    description: text('description'),
    createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text('updated_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index('academic_calendar_semester_date_idx').on(
      table.semesterId,
      table.startDate,
    ),
  ],
)

// Relations
export const semestersRelations = relations(semesters, ({ many }) => ({
  classes: many(classes),
  calendarEvents: many(academicCalendar),
}))

export const classesRelations = relations(classes, ({ one, many }) => ({
  semester: one(semesters, {
    fields: [classes.semesterId],
    references: [semesters.id],
  }),
  members: many(classMembers),
  courses: many(courses),
  scheduleWeeks: many(scheduleWeeks),
  agendas: many(agendas),
  attendanceSessions: many(attendanceSessions),
  calendarEvents: many(academicCalendar),
}))

export const usersRelations = relations(users, ({ many }) => ({
  memberships: many(classMembers),
  attendanceRecords: many(attendanceRecords),
}))

export const classMembersRelations = relations(classMembers, ({ one }) => ({
  classGroup: one(classes, {
    fields: [classMembers.classId],
    references: [classes.id],
  }),
  user: one(users, {
    fields: [classMembers.userId],
    references: [users.id],
  }),
}))

export const lecturersRelations = relations(lecturers, ({ many }) => ({
  courses: many(courses),
}))

export const coursesRelations = relations(courses, ({ one, many }) => ({
  classGroup: one(classes, {
    fields: [courses.classId],
    references: [classes.id],
  }),
  lecturer: one(lecturers, {
    fields: [courses.lecturerId],
    references: [lecturers.id],
  }),
  scheduleItems: many(scheduleItems),
  agendas: many(agendas),
  attendanceSessions: many(attendanceSessions),
}))

export const scheduleWeeksRelations = relations(scheduleWeeks, ({ one, many }) => ({
  classGroup: one(classes, {
    fields: [scheduleWeeks.classId],
    references: [classes.id],
  }),
  items: many(scheduleItems),
}))

export const scheduleItemsRelations = relations(scheduleItems, ({ one }) => ({
  week: one(scheduleWeeks, {
    fields: [scheduleItems.weekId],
    references: [scheduleWeeks.id],
  }),
  course: one(courses, {
    fields: [scheduleItems.courseId],
    references: [courses.id],
  }),
}))

export const agendasRelations = relations(agendas, ({ one }) => ({
  classGroup: one(classes, {
    fields: [agendas.classId],
    references: [classes.id],
  }),
  course: one(courses, {
    fields: [agendas.courseId],
    references: [courses.id],
  }),
  createdBy: one(users, {
    fields: [agendas.createdById],
    references: [users.id],
  }),
}))

export const attendanceSessionsRelations = relations(
  attendanceSessions,
  ({ one, many }) => ({
    classGroup: one(classes, {
      fields: [attendanceSessions.classId],
      references: [classes.id],
    }),
    course: one(courses, {
      fields: [attendanceSessions.courseId],
      references: [courses.id],
    }),
    createdBy: one(users, {
      fields: [attendanceSessions.createdById],
      references: [users.id],
    }),
    records: many(attendanceRecords),
  }),
)

export const attendanceRecordsRelations = relations(attendanceRecords, ({ one }) => ({
  session: one(attendanceSessions, {
    fields: [attendanceRecords.sessionId],
    references: [attendanceSessions.id],
  }),
  user: one(users, {
    fields: [attendanceRecords.userId],
    references: [users.id],
  }),
}))

export const academicCalendarRelations = relations(academicCalendar, ({ one }) => ({
  semester: one(semesters, {
    fields: [academicCalendar.semesterId],
    references: [semesters.id],
  }),
  classGroup: one(classes, {
    fields: [academicCalendar.classId],
    references: [classes.id],
  }),
}))
