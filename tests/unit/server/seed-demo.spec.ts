// @vitest-environment node
import { createClient } from '@libsql/client'
import { describe, expect, it } from 'vitest'
import { ensureDatabaseTables, seedDefaultAdmin } from '../../../server/database/bootstrap'
import { createDbFromClient } from '../../../server/database/client'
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
} from '../../../server/database/schema'
import { cleanDemoData, seedDemoData } from '../../../server/database/seed-demo'

async function createTestDb() {
  const client = createClient({ url: ':memory:' })
  const db = createDbFromClient(client)
  await ensureDatabaseTables(client)
  return { client, db }
}

describe('server/database/seed-demo', () => {
  it('populates all 12 tables with dense simulation data', async () => {
    const { client, db } = await createTestDb()
    const summary = await seedDemoData(db, {
      referenceDate: new Date(2026, 11, 29),
    })

    expect(summary.semesters).toBe(2)
    expect(summary.classes).toBe(3)
    expect(summary.lecturers).toBe(8)
    expect(summary.courses).toBe(16)
    expect(summary.scheduleWeeks).toBe(15)
    expect(summary.scheduleItems).toBeGreaterThanOrEqual(60)
    expect(summary.agendas).toBe(20)
    expect(summary.calendarEvents).toBeGreaterThanOrEqual(20)
    expect(summary.users).toBe(20)
    expect(summary.classMembers).toBe(30)
    expect(summary.attendanceSessions).toBe(10)
    expect(summary.attendanceRecords).toBe(180)

    expect(await db.select().from(semesters)).toHaveLength(2)
    expect(await db.select().from(classes)).toHaveLength(3)
    expect(await db.select().from(lecturers)).toHaveLength(8)
    expect(await db.select().from(courses)).toHaveLength(16)
    expect(await db.select().from(scheduleWeeks)).toHaveLength(15)
    expect((await db.select().from(scheduleItems)).length).toBeGreaterThanOrEqual(60)
    expect(await db.select().from(agendas)).toHaveLength(20)
    expect((await db.select().from(academicCalendar)).length).toBeGreaterThanOrEqual(20)
    expect(await db.select().from(users)).toHaveLength(20)
    expect(await db.select().from(classMembers)).toHaveLength(30)
    expect(await db.select().from(attendanceSessions)).toHaveLength(10)
    expect(await db.select().from(attendanceRecords)).toHaveLength(180)

    client.close()
  })

  it('is idempotent when executed multiple times', async () => {
    const { client, db } = await createTestDb()
    const referenceDate = new Date(2026, 11, 29)

    const first = await seedDemoData(db, { referenceDate })
    const second = await seedDemoData(db, { referenceDate })

    expect(first.agendas).toBe(20)
    expect(second.agendas).toBe(0)
    expect(second.calendarEvents).toBe(0)
    expect(await db.select().from(agendas)).toHaveLength(20)
    expect((await db.select().from(academicCalendar)).length).toBe(first.calendarEvents)
    expect(await db.select().from(users)).toHaveLength(20)

    client.close()
  })

  it('removes only demo-* data and preserves the default superadmin account', async () => {
    const { client, db } = await createTestDb()
    await seedDefaultAdmin(db, 'AdminPass123!')
    const seeded = await seedDemoData(db, { referenceDate: new Date(2026, 11, 29) })

    const removed = await cleanDemoData(db)
    expect(removed.semesters).toBe(seeded.semesters)
    expect(removed.classes).toBe(seeded.classes)
    expect(removed.lecturers).toBe(seeded.lecturers)
    expect(removed.courses).toBe(seeded.courses)
    expect(removed.scheduleWeeks).toBe(seeded.scheduleWeeks)
    expect(removed.scheduleItems).toBe(seeded.scheduleItems)
    expect(removed.agendas).toBe(seeded.agendas)
    expect(removed.calendarEvents).toBe(seeded.calendarEvents)
    expect(removed.users).toBe(seeded.users)
    expect(removed.classMembers).toBe(seeded.classMembers)
    expect(removed.attendanceSessions).toBe(seeded.attendanceSessions)
    expect(removed.attendanceRecords).toBe(seeded.attendanceRecords)

    expect(await db.select().from(semesters)).toHaveLength(0)
    expect(await db.select().from(classes)).toHaveLength(0)
    expect(await db.select().from(lecturers)).toHaveLength(0)
    expect(await db.select().from(courses)).toHaveLength(0)
    expect(await db.select().from(scheduleWeeks)).toHaveLength(0)
    expect(await db.select().from(scheduleItems)).toHaveLength(0)
    expect(await db.select().from(agendas)).toHaveLength(0)
    expect(await db.select().from(academicCalendar)).toHaveLength(0)
    expect(await db.select().from(classMembers)).toHaveLength(0)
    expect(await db.select().from(attendanceSessions)).toHaveLength(0)
    expect(await db.select().from(attendanceRecords)).toHaveLength(0)

    const remainingUsers = await db.select().from(users)
    expect(remainingUsers).toHaveLength(1)
    expect(remainingUsers[0]?.id).toBe('user-superadmin-default')
    expect(remainingUsers[0]?.role).toBe('superadmin')

    client.close()
  })
})
