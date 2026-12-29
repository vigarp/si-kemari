import { and, asc, eq, isNull, or } from 'drizzle-orm'
import type { AcademicCalendarEvent, CalendarCategory } from '#shared/types/domain'
import type { AppDatabase } from '../database/client'
import { academicCalendar } from '../database/schema'

export const CATEGORY_COLORS: Record<CalendarCategory, string> = {
  event: '#3b82f6',
  prodi: '#8b5cf6',
  kampus: '#10b981',
  nasional: '#ef4444',
}

export interface ListCalendarFilter {
  semesterId: string
  classId?: string | null
  category?: CalendarCategory | null
}

export interface CalendarEventInput {
  semesterId: string
  classId?: string | null
  title: string
  category: CalendarCategory
  startDate: string
  endDate?: string | null
  color?: string
  description?: string | null
}

export async function listCalendarEvents(
  db: AppDatabase,
  filter: ListCalendarFilter,
): Promise<AcademicCalendarEvent[]> {
  const conditions = [eq(academicCalendar.semesterId, filter.semesterId)]

  if (filter.classId) {
    const scope = or(
      isNull(academicCalendar.classId),
      eq(academicCalendar.classId, filter.classId),
    )
    if (scope) conditions.push(scope)
  }

  if (filter.category) {
    conditions.push(eq(academicCalendar.category, filter.category))
  }

  const rows = await db
    .select({
      id: academicCalendar.id,
      semesterId: academicCalendar.semesterId,
      classId: academicCalendar.classId,
      title: academicCalendar.title,
      category: academicCalendar.category,
      startDate: academicCalendar.startDate,
      endDate: academicCalendar.endDate,
      color: academicCalendar.color,
      description: academicCalendar.description,
    })
    .from(academicCalendar)
    .where(and(...conditions))
    .orderBy(asc(academicCalendar.startDate), asc(academicCalendar.id))

  return rows
}

export async function createCalendarEvent(
  db: AppDatabase,
  input: CalendarEventInput,
): Promise<AcademicCalendarEvent> {
  const inserted = await db
    .insert(academicCalendar)
    .values({
      semesterId: input.semesterId,
      classId: input.classId ?? null,
      title: input.title,
      category: input.category,
      startDate: input.startDate,
      endDate: input.endDate ?? null,
      color: input.color ?? CATEGORY_COLORS[input.category],
      description: input.description ?? null,
    })
    .returning({
      id: academicCalendar.id,
      semesterId: academicCalendar.semesterId,
      classId: academicCalendar.classId,
      title: academicCalendar.title,
      category: academicCalendar.category,
      startDate: academicCalendar.startDate,
      endDate: academicCalendar.endDate,
      color: academicCalendar.color,
      description: academicCalendar.description,
    })

  return inserted[0]!
}

export async function updateCalendarEvent(
  db: AppDatabase,
  id: number,
  input: CalendarEventInput,
): Promise<AcademicCalendarEvent | null> {
  const updated = await db
    .update(academicCalendar)
    .set({
      semesterId: input.semesterId,
      classId: input.classId ?? null,
      title: input.title,
      category: input.category,
      startDate: input.startDate,
      endDate: input.endDate ?? null,
      color: input.color ?? CATEGORY_COLORS[input.category],
      description: input.description ?? null,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(academicCalendar.id, id))
    .returning({
      id: academicCalendar.id,
      semesterId: academicCalendar.semesterId,
      classId: academicCalendar.classId,
      title: academicCalendar.title,
      category: academicCalendar.category,
      startDate: academicCalendar.startDate,
      endDate: academicCalendar.endDate,
      color: academicCalendar.color,
      description: academicCalendar.description,
    })

  return updated[0] ?? null
}

export async function deleteCalendarEvent(db: AppDatabase, id: number): Promise<boolean> {
  const deleted = await db
    .delete(academicCalendar)
    .where(eq(academicCalendar.id, id))
    .returning({ id: academicCalendar.id })
  return deleted.length > 0
}
