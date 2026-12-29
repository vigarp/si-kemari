import { asc, eq, inArray } from 'drizzle-orm'
import type { Course, ScheduleItem, ScheduleMode, ScheduleWeek } from '#shared/types/domain'
import { getPekanSortOrder } from '#shared/utils/week'
import type { AppDatabase } from '../database/client'
import { courses, lecturers, scheduleItems, scheduleWeeks } from '../database/schema'

function parseMeetingsJson(raw: string): number[] {
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((n): n is number => typeof n === 'number' && Number.isFinite(n))
  } catch {
    return []
  }
}

export interface ClassScheduleResult {
  courses: Course[]
  weeks: ScheduleWeek[]
}

export async function getClassSchedule(
  db: AppDatabase,
  classId: string,
): Promise<ClassScheduleResult> {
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

  const courseMap = new Map(courseRows.map((c) => [c.id, c]))

  const weekRows = await db
    .select()
    .from(scheduleWeeks)
    .where(eq(scheduleWeeks.classId, classId))
    .orderBy(asc(scheduleWeeks.sortOrder))

  const weekIds = weekRows.map((w) => w.id)
  const itemRows =
    weekIds.length > 0
      ? await db.select().from(scheduleItems).where(inArray(scheduleItems.weekId, weekIds))
      : []

  const itemsByWeek = new Map<string, ScheduleItem[]>()
  for (const row of itemRows) {
    const course = courseMap.get(row.courseId)
    const hydrated: ScheduleItem = {
      id: row.id,
      weekId: row.weekId,
      courseId: row.courseId,
      mode: row.mode,
      meetings: parseMeetingsJson(row.meetingsJson),
      timeOverride: row.timeOverride,
      courseName: course?.name,
      courseCode: course?.code ?? null,
      sks: course?.sks,
      lecturerName: course?.lecturerName ?? null,
      timeSlot: row.timeOverride ?? course?.timeSlot ?? null,
      room: course?.room ?? null,
    }
    const list = itemsByWeek.get(row.weekId) ?? []
    list.push(hydrated)
    itemsByWeek.set(row.weekId, list)
  }

  const weeks: ScheduleWeek[] = weekRows.map((w) => ({
    id: w.id,
    classId: w.classId,
    weekCode: w.weekCode,
    sortOrder: w.sortOrder,
    label: w.label,
    daringStartDate: w.daringStartDate,
    daringEndDate: w.daringEndDate,
    luringDate: w.luringDate,
    items: itemsByWeek.get(w.id) ?? [],
  }))

  return { courses: courseRows, weeks }
}

export interface UpsertScheduleWeekInput {
  id?: string
  classId: string
  weekCode: string
  label: string
  daringStartDate?: string | null
  daringEndDate?: string | null
  luringDate?: string | null
  items?: Array<{
    courseId: string
    mode: ScheduleMode
    meetings: number[]
    timeOverride?: string | null
  }>
}

function buildWeekId(classId: string, weekCode: string, explicitId?: string): string {
  if (explicitId) return explicitId
  const cleanCode = weekCode.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  return `wk-${classId}-${cleanCode}`
}

export async function upsertScheduleWeek(
  db: AppDatabase,
  input: UpsertScheduleWeekInput,
): Promise<string> {
  const weekId = buildWeekId(input.classId, input.weekCode, input.id)
  const sortOrder = getPekanSortOrder(input.weekCode)

  await db
    .insert(scheduleWeeks)
    .values({
      id: weekId,
      classId: input.classId,
      weekCode: input.weekCode,
      sortOrder,
      label: input.label,
      daringStartDate: input.daringStartDate ?? null,
      daringEndDate: input.daringEndDate ?? null,
      luringDate: input.luringDate ?? null,
    })
    .onConflictDoUpdate({
      target: [scheduleWeeks.classId, scheduleWeeks.weekCode],
      set: {
        sortOrder,
        label: input.label,
        daringStartDate: input.daringStartDate ?? null,
        daringEndDate: input.daringEndDate ?? null,
        luringDate: input.luringDate ?? null,
      },
    })

  const existing = await db
    .select({ id: scheduleWeeks.id })
    .from(scheduleWeeks)
    .where(eq(scheduleWeeks.classId, input.classId))

  const targetWeekRow = existing.find((r) => r.id === weekId) ?? existing[0]
  const resolvedWeekId = targetWeekRow?.id ?? weekId

  if (input.items) {
    await db.delete(scheduleItems).where(eq(scheduleItems.weekId, resolvedWeekId))
    for (let i = 0; i < input.items.length; i++) {
      const item = input.items[i]!
      await db.insert(scheduleItems).values({
        id: `${resolvedWeekId}-${item.mode}-${i}`,
        weekId: resolvedWeekId,
        courseId: item.courseId,
        mode: item.mode,
        meetingsJson: JSON.stringify(item.meetings),
        timeOverride: item.timeOverride ?? null,
      })
    }
  }

  return resolvedWeekId
}

export async function importScheduleWeeks(
  db: AppDatabase,
  classId: string,
  weeks: Array<Omit<UpsertScheduleWeekInput, 'classId'>>,
): Promise<number> {
  for (const week of weeks) {
    await upsertScheduleWeek(db, { ...week, classId })
  }
  return weeks.length
}
