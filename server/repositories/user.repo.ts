import { eq, or, sql } from 'drizzle-orm'
import type { UserMembership } from '#shared/types/domain'
import type { AppDatabase } from '../database/client'
import { classMembers, classes, semesters, users } from '../database/schema'

export type UserRow = typeof users.$inferSelect

export async function findUserByLogin(
  db: AppDatabase,
  identifier: string,
): Promise<UserRow | null> {
  const normalized = identifier.trim().toLowerCase()
  if (!normalized) return null

  const rows = await db
    .select()
    .from(users)
    .where(
      or(
        sql`LOWER(${users.username}) = ${normalized}`,
        sql`LOWER(${users.nim}) = ${normalized}`,
      ),
    )
    .limit(1)

  return rows[0] ?? null
}

export async function findUserById(
  db: AppDatabase,
  userId: string,
): Promise<UserRow | null> {
  const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1)
  return rows[0] ?? null
}

export async function listUserMemberships(
  db: AppDatabase,
  userId: string,
): Promise<UserMembership[]> {
  const rows = await db
    .select({
      classId: classes.id,
      classCode: classes.code,
      className: classes.name,
      semesterId: semesters.id,
      semesterCode: semesters.code,
      semesterName: semesters.name,
      memberRole: classMembers.memberRole,
      isGuest: classMembers.isGuest,
    })
    .from(classMembers)
    .innerJoin(classes, eq(classMembers.classId, classes.id))
    .innerJoin(semesters, eq(classes.semesterId, semesters.id))
    .where(eq(classMembers.userId, userId))

  return rows
}

export async function updateUserPasswordHash(
  db: AppDatabase,
  userId: string,
  passwordHash: string,
): Promise<void> {
  await db
    .update(users)
    .set({
      passwordHash,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(eq(users.id, userId))
}

export async function updateUserProfile(
  db: AppDatabase,
  userId: string,
  patch: { fullName?: string; phone?: string | null },
): Promise<UserRow | null> {
  const updateData: Partial<typeof users.$inferInsert> = {
    updatedAt: new Date().toISOString(),
  }
  if (patch.fullName !== undefined) updateData.fullName = patch.fullName
  if (patch.phone !== undefined) updateData.phone = patch.phone

  await db.update(users).set(updateData).where(eq(users.id, userId))
  return findUserById(db, userId)
}

export async function updateUserMentariToken(
  db: AppDatabase,
  userId: string,
  encryptedToken: string | null,
): Promise<string | null> {
  const updatedAt = encryptedToken ? new Date().toISOString() : null
  await db
    .update(users)
    .set({
      encryptedMentariToken: encryptedToken,
      mentariTokenUpdatedAt: updatedAt,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(users.id, userId))

  return updatedAt
}
