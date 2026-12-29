// @vitest-environment node
import { createClient } from '@libsql/client'
import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { createDbFromClient } from '../../../server/database/client'
import { ensureDatabaseTables } from '../../../server/database/bootstrap'
import { classMembers, users } from '../../../server/database/schema'
import {
  bulkUpsertClassStudents,
  cloneClassMembers,
  deleteClass,
  deleteCourse,
  deleteLecturer,
  deleteSemester,
  listLecturers,
  removeClassMember,
  upsertClass,
  upsertClassStudent,
  upsertCourse,
  upsertLecturer,
  upsertSemester,
} from '../../../server/repositories/admin.repo'
import { hashPassword, verifyPassword } from '../../../server/utils/password'

async function createDb() {
  const client = createClient({ url: ':memory:' })
  const db = createDbFromClient(client)
  await ensureDatabaseTables(client)
  return { client, db }
}

describe('server/repositories/admin.repo', () => {
  it('manages semesters, classes, and clones non-guest members idempotently', async () => {
    const { client, db } = await createDb()

    const s1 = await upsertSemester(db, { code: '20261', name: 'Ganjil 2026/2027', isActive: true })
    const s2 = await upsertSemester(db, { code: '20262', name: 'Genap 2026/2027', isActive: true })
    expect(s1.isActive).toBe(true)
    expect(s2.isActive).toBe(true)

    const c1 = await upsertClass(db, {
      code: '03SIFE003',
      name: 'Kelas 3',
      programStudy: 'Sistem Informasi',
      semesterId: s1.id,
      isDefault: true,
    })
    const c2 = await upsertClass(db, {
      code: '04SIFE003',
      name: 'Kelas 4',
      programStudy: 'Sistem Informasi',
      semesterId: s2.id,
      isDefault: true,
    })

    await upsertClassStudent(db, { classId: c1.id, nim: '25101', fullName: 'ADAM', isGuest: false })
    await upsertClassStudent(db, { classId: c1.id, nim: '25102', fullName: 'TAMU', isGuest: true })

    expect(await cloneClassMembers(db, c1.id, c1.id)).toBe(0)
    expect(await cloneClassMembers(db, c1.id, c2.id)).toBe(1)
    expect(await cloneClassMembers(db, c1.id, c2.id)).toBe(0)

    const c2Members = await db.select().from(classMembers).where(eq(classMembers.classId, c2.id))
    expect(c2Members).toHaveLength(1)

    expect(await deleteClass(db, c2.id)).toBe(true)
    expect(await deleteClass(db, 'missing')).toBe(false)
    expect(await deleteSemester(db, s2.id)).toBe(true)
    expect(await deleteSemester(db, 'missing')).toBe(false)

    client.close()
  })

  it('manages lecturers and courses', async () => {
    const { client, db } = await createDb()
    const sem = await upsertSemester(db, { code: '20261', name: 'Ganjil', isActive: true })
    const cls = await upsertClass(db, {
      code: '03SIFE003',
      name: 'Kelas 3',
      programStudy: 'Sistem Informasi',
      semesterId: sem.id,
    })

    const lec = await upsertLecturer(db, {
      name: 'Pak Harits',
      phone: '0812-3456-7890',
      email: 'harits@example.com',
    })
    expect(lec.phone).toBe('6281234567890')
    expect(await listLecturers(db)).toHaveLength(1)

    const crs = await upsertCourse(db, {
      classId: cls.id,
      code: '22SIF0103',
      name: 'Java I',
      sks: 3,
      lecturerId: lec.id,
    })
    expect(crs.sks).toBe(3)

    expect(await deleteCourse(db, crs.id)).toBe(true)
    expect(await deleteCourse(db, 'missing')).toBe(false)
    expect(await deleteLecturer(db, lec.id)).toBe(true)
    expect(await deleteLecturer(db, 'missing')).toBe(false)

    client.close()
  })

  it('preserves existing passwordHash when bulk-upserting existing students', async () => {
    const { client, db } = await createDb()
    const sem = await upsertSemester(db, { code: '20261', name: 'Ganjil', isActive: true })
    const cls = await upsertClass(db, {
      code: '03SIFE003',
      name: 'Kelas 3',
      programStudy: 'Sistem Informasi',
      semesterId: sem.id,
    })

    const { userId } = await upsertClassStudent(db, {
      classId: cls.id,
      nim: '251011700310',
      fullName: 'ADAM',
      phone: '081211112222',
    })

    // Simulate user changing their password to a custom secret
    const customHash = await hashPassword('MyCustomSecret!99')
    await db.update(users).set({ passwordHash: customHash }).where(eq(users.id, userId))

    // Bulk upsert updates name & phone, must preserve passwordHash
    const count = await bulkUpsertClassStudents(db, cls.id, [
      { nim: '251011700310', fullName: 'ADAM BURHANUDIN', phone: '081299998888' },
      { nim: '251011700333', fullName: 'AHMAD SANDI' },
    ])
    expect(count).toBe(2)

    const [adam] = await db.select().from(users).where(eq(users.id, userId))
    expect(adam?.fullName).toBe('ADAM BURHANUDIN')
    expect(adam?.phone).toBe('6281299998888')
    expect(await verifyPassword('MyCustomSecret!99', adam!.passwordHash)).toBe(true)

    expect(await removeClassMember(db, cls.id, userId)).toBe(true)
    expect(await removeClassMember(db, cls.id, userId)).toBe(false)

    client.close()
  })
})
