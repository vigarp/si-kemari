// @vitest-environment node
import { createClient } from '@libsql/client'
import { describe, expect, it } from 'vitest'
import { createDbFromClient } from '../../../server/database/client'
import { ensureDatabaseTables } from '../../../server/database/bootstrap'
import { classes, courses, lecturers, semesters } from '../../../server/database/schema'
import {
  createAgenda,
  deleteAgenda,
  listAgendas,
  updateAgenda,
} from '../../../server/repositories/agenda.repo'
import {
  createCalendarEvent,
  deleteCalendarEvent,
  listCalendarEvents,
  updateCalendarEvent,
} from '../../../server/repositories/calendar.repo'
import {
  getClassSchedule,
  importScheduleWeeks,
  upsertScheduleWeek,
} from '../../../server/repositories/schedule.repo'

async function setupDb() {
  const client = createClient({ url: ':memory:' })
  const db = createDbFromClient(client)
  await ensureDatabaseTables(client)

  await db.insert(semesters).values({
    id: 'sem-1',
    code: '20261',
    name: 'Ganjil 2026/2027',
    isActive: true,
  })
  await db.insert(classes).values({
    id: 'cls-1',
    code: '03SIFE003',
    name: 'Kelas 03SIFE003',
    programStudy: 'Sistem Informasi',
    semesterId: 'sem-1',
    isDefault: true,
  })
  await db.insert(lecturers).values({
    id: 'lec-1',
    name: 'Pak Harits',
  })
  await db.insert(courses).values({
    id: 'crs-1',
    classId: 'cls-1',
    code: '22SIF0103',
    name: 'Java I',
    sks: 3,
    timeSlot: '07.40 - 09.20',
    room: 'Viktor B.301',
    lecturerId: 'lec-1',
    sortOrder: 0,
  })

  return { client, db }
}

describe('server/repositories (schedule, agenda, calendar)', () => {
  it('upserts, imports, and hydrates class schedule weeks and items', async () => {
    const { client, db } = await setupDb()

    const empty = await getClassSchedule(db, 'cls-1')
    expect(empty.courses).toHaveLength(1)
    expect(empty.weeks).toHaveLength(0)

    await upsertScheduleWeek(db, {
      classId: 'cls-1',
      weekCode: 'UTS',
      label: 'Pekan UTS',
      items: [{ courseId: 'crs-1', mode: 'luring', meetings: [8], timeOverride: '08.00 - 10.00' }],
    })
    await importScheduleWeeks(db, 'cls-1', [
      {
        weekCode: 'I',
        label: 'Pekan 1',
        daringStartDate: '2026-08-31',
        daringEndDate: '2026-09-05',
        items: [{ courseId: 'crs-1', mode: 'daring', meetings: [1] }],
      },
      {
        weekCode: 'VIII',
        label: 'Pekan 8',
        items: [],
      },
    ])

    const hydrated = await getClassSchedule(db, 'cls-1')
    expect(hydrated.weeks.map((w) => w.weekCode)).toEqual(['I', 'UTS', 'VIII'])
    expect(hydrated.weeks[0]?.items[0]?.courseName).toBe('Java I')
    expect(hydrated.weeks[1]?.items[0]?.timeSlot).toBe('08.00 - 10.00')
    expect(hydrated.weeks[0]?.items[0]?.room).toBe('Viktor B.301')
    expect(hydrated.weeks[0]?.items[0]?.lecturerName).toBe('Pak Harits')

    client.close()
  })

  it('performs agenda CRUD with UTS/UAS sort order and week filters', async () => {
    const { client, db } = await setupDb()

    const a1 = await createAgenda(
      db,
      {
        classId: 'cls-1',
        courseNameSnapshot: 'Java I',
        weekCode: 'VIII',
        title: 'Tugas Pekan 8',
        deadlineType: 'week_only',
      },
      null,
    )
    const a2 = await createAgenda(
      db,
      {
        classId: 'cls-1',
        courseNameSnapshot: 'Java I',
        weekCode: 'UTS',
        title: 'Project UTS',
        deadlineType: 'datetime',
        deadlineDate: '2026-10-20',
        deadlineTime: '23:59',
      },
      null,
    )

    const all = await listAgendas(db, { classId: 'cls-1' })
    expect(all.map((a) => a.weekCode)).toEqual(['UTS', 'VIII'])

    const from8 = await listAgendas(db, { classId: 'cls-1', fromWeek: 'VIII' })
    expect(from8).toHaveLength(1)

    const exactUts = await listAgendas(db, { classId: 'cls-1', exactWeek: 'uts' })
    expect(exactUts).toHaveLength(1)
    expect(exactUts[0]?.id).toBe(a2.id)

    const updated = await updateAgenda(db, a1.id, {
      title: 'Tugas Pekan 8 Revisi',
      isCompleted: true,
    })
    expect(updated?.title).toBe('Tugas Pekan 8 Revisi')
    expect(updated?.isCompleted).toBe(true)
    expect(await updateAgenda(db, 99999, { title: 'Nope' })).toBeNull()

    expect(await deleteAgenda(db, a1.id)).toBe(true)
    expect(await deleteAgenda(db, a1.id)).toBe(false)

    client.close()
  })

  it('performs calendar CRUD with semester/class scoping and category filter', async () => {
    const { client, db } = await setupDb()

    const globalEv = await createCalendarEvent(db, {
      semesterId: 'sem-1',
      title: 'Hari Kemerdekaan',
      category: 'nasional',
      startDate: '2026-08-17',
    })
    const classEv = await createCalendarEvent(db, {
      semesterId: 'sem-1',
      classId: 'cls-1',
      title: 'Rapat Kelas',
      category: 'event',
      startDate: '2026-09-01',
    })

    expect(globalEv.color).toBe('#ef4444')
    expect((await listCalendarEvents(db, { semesterId: 'sem-1', classId: 'cls-1' }))).toHaveLength(2)
    expect(
      await listCalendarEvents(db, { semesterId: 'sem-1', classId: 'cls-1', category: 'nasional' }),
    ).toHaveLength(1)

    const updated = await updateCalendarEvent(db, classEv.id, {
      semesterId: 'sem-1',
      classId: 'cls-1',
      title: 'Rapat Kelas Update',
      category: 'prodi',
      startDate: '2026-09-02',
    })
    expect(updated?.color).toBe('#8b5cf6')
    expect(
      await updateCalendarEvent(db, 99999, {
        semesterId: 'sem-1',
        title: 'Nope',
        category: 'event',
        startDate: '2026-09-01',
      }),
    ).toBeNull()

    expect(await deleteCalendarEvent(db, classEv.id)).toBe(true)
    expect(await deleteCalendarEvent(db, classEv.id)).toBe(false)

    client.close()
  })
})
