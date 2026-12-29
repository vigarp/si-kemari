import { eq } from 'drizzle-orm'
import type { AgendaItem, DeadlineType } from '#shared/types/domain'
import { getPekanSortOrder } from '#shared/utils/week'
import type { AppDatabase } from '../database/client'
import { agendas } from '../database/schema'

export interface ListAgendasFilter {
  classId: string
  fromWeek?: string | null
  exactWeek?: string | null
}

export interface CreateAgendaInput {
  classId: string
  courseId?: string | null
  courseNameSnapshot: string
  weekCode: string
  meetingNo?: number | null
  title: string
  description?: string | null
  deadlineType: DeadlineType
  deadlineDate?: string | null
  deadlineTime?: string | null
}

export interface UpdateAgendaPatch {
  courseId?: string | null
  courseNameSnapshot?: string
  weekCode?: string
  meetingNo?: number | null
  title?: string
  description?: string | null
  deadlineType?: DeadlineType
  deadlineDate?: string | null
  deadlineTime?: string | null
  isCompleted?: boolean
}

export async function listAgendas(
  db: AppDatabase,
  filter: ListAgendasFilter,
): Promise<AgendaItem[]> {
  const rows = await db
    .select()
    .from(agendas)
    .where(eq(agendas.classId, filter.classId))

  const sorted = [...rows].sort((a, b) => {
    const orderDiff = getPekanSortOrder(a.weekCode) - getPekanSortOrder(b.weekCode)
    return orderDiff !== 0 ? orderDiff : a.id - b.id
  })

  if (filter.exactWeek) {
    const target = filter.exactWeek.trim().toUpperCase()
    return sorted.filter((row) => row.weekCode.trim().toUpperCase() === target)
  }

  if (filter.fromWeek) {
    const minOrder = getPekanSortOrder(filter.fromWeek)
    return sorted.filter((row) => getPekanSortOrder(row.weekCode) >= minOrder)
  }

  return sorted
}

export async function createAgenda(
  db: AppDatabase,
  input: CreateAgendaInput,
  createdById: string | null,
): Promise<AgendaItem> {
  const inserted = await db
    .insert(agendas)
    .values({
      classId: input.classId,
      courseId: input.courseId ?? null,
      courseNameSnapshot: input.courseNameSnapshot,
      weekCode: input.weekCode,
      meetingNo: input.meetingNo ?? null,
      title: input.title,
      description: input.description ?? null,
      deadlineType: input.deadlineType,
      deadlineDate: input.deadlineType === 'week_only' ? null : (input.deadlineDate ?? null),
      deadlineTime: input.deadlineType === 'datetime' ? (input.deadlineTime ?? null) : null,
      createdById,
    })
    .returning()

  return inserted[0]!
}

export async function updateAgenda(
  db: AppDatabase,
  id: number,
  patch: UpdateAgendaPatch,
): Promise<AgendaItem | null> {
  const existingRows = await db.select().from(agendas).where(eq(agendas.id, id)).limit(1)
  if (existingRows.length === 0) return null

  const updateData: Partial<typeof agendas.$inferInsert> = {
    updatedAt: new Date().toISOString(),
  }
  if (patch.courseId !== undefined) updateData.courseId = patch.courseId
  if (patch.courseNameSnapshot !== undefined) updateData.courseNameSnapshot = patch.courseNameSnapshot
  if (patch.weekCode !== undefined) updateData.weekCode = patch.weekCode
  if (patch.meetingNo !== undefined) updateData.meetingNo = patch.meetingNo
  if (patch.title !== undefined) updateData.title = patch.title
  if (patch.description !== undefined) updateData.description = patch.description
  if (patch.deadlineType !== undefined) updateData.deadlineType = patch.deadlineType
  if (patch.deadlineDate !== undefined) updateData.deadlineDate = patch.deadlineDate
  if (patch.deadlineTime !== undefined) updateData.deadlineTime = patch.deadlineTime
  if (patch.isCompleted !== undefined) updateData.isCompleted = patch.isCompleted

  const updated = await db
    .update(agendas)
    .set(updateData)
    .where(eq(agendas.id, id))
    .returning()

  return updated[0] ?? null
}

export async function deleteAgenda(db: AppDatabase, id: number): Promise<boolean> {
  const deleted = await db.delete(agendas).where(eq(agendas.id, id)).returning({ id: agendas.id })
  return deleted.length > 0
}
