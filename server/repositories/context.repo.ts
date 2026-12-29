import { desc } from 'drizzle-orm'
import type { AcademicContext } from '#shared/types/domain'
import type { AppDatabase } from '../database/client'
import { classes, semesters } from '../database/schema'

export async function getAcademicContext(db: AppDatabase): Promise<AcademicContext> {
  const semesterRows = await db
    .select()
    .from(semesters)
    .orderBy(desc(semesters.isActive), desc(semesters.code))

  const classRows = await db
    .select()
    .from(classes)
    .orderBy(desc(classes.isDefault), desc(classes.code))

  const activeSemester = semesterRows.find((s) => s.isActive) ?? semesterRows[0] ?? null
  const defaultClass =
    (activeSemester
      ? classRows.find((c) => c.semesterId === activeSemester.id && c.isDefault) ??
        classRows.find((c) => c.semesterId === activeSemester.id)
      : null) ??
    classRows.find((c) => c.isDefault) ??
    classRows[0] ??
    null

  return {
    semesters: semesterRows,
    classes: classRows,
    defaultSemesterId: activeSemester?.id ?? null,
    defaultClassId: defaultClass?.id ?? null,
  }
}
