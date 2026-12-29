// @vitest-environment node
import { createClient } from '@libsql/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createDbFromClient } from '../../../server/database/client'
import {
  ensureDatabaseTables,
  resetDatabaseTables,
  seedDefaultAdmin,
  seedFromSife003Data,
  type Sife003SeedInput,
} from '../../../server/database/bootstrap'
import { getAcademicContext } from '../../../server/repositories/context.repo'
import { courses, users } from '../../../server/database/schema'

async function createTestDb() {
  const client = createClient({ url: ':memory:' })
  const db = createDbFromClient(client)
  await ensureDatabaseTables(client)
  return { client, db }
}

const sampleSeed: Sife003SeedInput = {
  schedule: {
    akademik: {
      kelas: '03SIFE003',
      semester: 'Ganjil 2026/2027 (20261)',
    },
    master_mata_kuliah: [
      {
        kode: '22SIF0103',
        nama: 'Pemrograman Berorientasi Obyek (Java I)',
        sks: 3,
        kelompok: 1,
        jam: '07.40 - 09.20',
        dosen: 'ABDURRAHMAN HARITS',
      },
      {
        kode: '22SIF0132',
        nama: 'Rekayasa Web',
        sks: 2,
        kelompok: 1,
        jam: '09.20 - 11.00',
        dosen: 'AFIF EFENDI',
      },
    ],
    jadwal_per_pekan: [
      {
        pekan: 'I',
        tanggal_daring: '31 Agustus – 5 September 2026',
        tanggal_luring: '5 September 2026',
        daring: [{ mata_kuliah: 'Rekayasa Web', pertemuan: [1] }],
        luring: [
          {
            mata_kuliah: 'Pemrograman Berorientasi Obyek (Java I)',
            pertemuan: [1],
            jam: '07.40 - 09.20',
          },
          { mata_kuliah: 'Matkul Tidak Ada', pertemuan: [1] },
        ],
      },
    ],
  },
  attendance: {
    courses: [
      { id: 'old-java', name: 'Pemrograman Berorientasi Obyek (Java I)' },
      { id: 'old-unknown', name: 'Unknown Course' },
    ],
    mainStudents: [
      {
        id: 'stu-1',
        nim: '251011700310',
        name: 'ADAM LUBIS',
        phone: '081234567890',
        isGuest: false,
      },
      {
        id: 'stu-2',
        nim: '251011700333',
        name: 'AHMAD SANDI',
        isGuest: true,
        courseIds: ['old-java'],
      },
    ],
    sessions: [
      {
        id: 'sess-1',
        courseId: 'old-java',
        date: '2026-09-05',
        meetingNo: 1,
        records: { 'stu-1': 'present', 'stu-2': 'permit' },
      },
      {
        id: 'sess-skip',
        courseId: 'old-unknown',
        date: '2026-09-05',
      },
    ],
  },
  holidays: {
    data: [
      { date: '2026-01-01', name: 'Tahun Baru 2026' },
      { date: '2026-02-16', name: 'Imlek', is_cuti_bersama: true },
    ],
  },
}

describe('server/database/bootstrap & context repo', () => {
  const originalEnv = process.env.NODE_ENV

  afterEach(() => {
    process.env.NODE_ENV = originalEnv
    vi.restoreAllMocks()
  })

  it('creates default admin idempotently and skips in production without password', async () => {
    const { client, db } = await createTestDb()
    process.env.NODE_ENV = 'production'
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(await seedDefaultAdmin(db, '')).toBe(false)
    expect(warnSpy).toHaveBeenCalledTimes(1)

    process.env.NODE_ENV = 'test'
    expect(await seedDefaultAdmin(db, 'StrongPass123!')).toBe(true)
    expect(await seedDefaultAdmin(db, 'StrongPass123!')).toBe(false)

    const userRows = await db.select().from(users)
    expect(userRows).toHaveLength(1)
    expect(userRows[0]?.role).toBe('superadmin')
    client.close()
  })

  it('seeds sife003 dataset idempotently and exposes academic context', async () => {
    const { client, db } = await createTestDb()

    expect(await seedFromSife003Data(db, {})).toEqual({ semesterId: null, classId: null })

    const seeded = await seedFromSife003Data(db, sampleSeed)
    expect(seeded.semesterId).toBe('sem-20261')
    expect(seeded.classId).toBe('cls-03sife003')

    // Re-running seed should remain idempotent for unique tables
    await seedFromSife003Data(db, sampleSeed)

    const courseRows = await db.select().from(courses)
    expect(courseRows).toHaveLength(2)

    const ctx = await getAcademicContext(db)
    expect(ctx.semesters).toHaveLength(1)
    expect(ctx.classes).toHaveLength(1)
    expect(ctx.defaultSemesterId).toBe('sem-20261')
    expect(ctx.defaultClassId).toBe('cls-03sife003')
    client.close()
  })

  it('drops legacy and existing tables cleanly then recreates schema', async () => {
    const { client, db } = await createTestDb()
    await client.execute('CREATE TABLE legacy_agenda (id INTEGER PRIMARY KEY)')
    await client.execute('INSERT INTO legacy_agenda (id) VALUES (1)')
    await seedFromSife003Data(db, sampleSeed)

    const dropped = await resetDatabaseTables(client)
    expect(dropped).toContain('legacy_agenda')
    expect(dropped).toContain('semesters')

    const tables = await client.execute(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'legacy_agenda'",
    )
    expect(tables.rows).toHaveLength(0)

    const ctx = await getAcademicContext(db)
    expect(ctx.semesters).toHaveLength(0)
    expect(ctx.classes).toHaveLength(0)
    client.close()
  })

  it('drops tables with dangling foreign keys cleanly in one stream', async () => {
    const client = createClient({ url: ':memory:' })
    await client.executeMultiple(`
      PRAGMA foreign_keys = ON;
      CREATE TABLE students (id TEXT PRIMARY KEY);
      CREATE TABLE attendance_records (
        id INTEGER PRIMARY KEY,
        student_id TEXT NOT NULL,
        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
      );
      INSERT INTO students (id) VALUES ('s1');
      INSERT INTO attendance_records (id, student_id) VALUES (1, 's1');
    `)

    const dropped = await resetDatabaseTables(client)
    expect(dropped).toContain('students')
    expect(dropped).toContain('attendance_records')

    const legacyTable = await client.execute(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'students'",
    )
    expect(legacyTable.rows).toHaveLength(0)

    const freshRecords = await client.execute('SELECT COUNT(*) AS count FROM attendance_records')
    expect(Number(freshRecords.rows[0]?.count ?? 0)).toBe(0)
    client.close()
  })

  it('auto-migrates legacy courses table by adding missing room column', async () => {
    const client = createClient({ url: ':memory:' })
    await client.execute(`
      CREATE TABLE courses (
        id TEXT PRIMARY KEY NOT NULL,
        class_id TEXT NOT NULL,
        code TEXT,
        name TEXT NOT NULL,
        sks INTEGER NOT NULL DEFAULT 2,
        group_no INTEGER,
        time_slot TEXT,
        lecturer_id TEXT,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `)

    await ensureDatabaseTables(client)

    const info = await client.execute('PRAGMA table_info(courses)')
    const columns = info.rows.map((row) => String(row.name))
    expect(columns).toContain('room')
    client.close()
  })
})
