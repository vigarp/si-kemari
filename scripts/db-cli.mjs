import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createJiti } from 'jiti'

const SAFE_TABLE_NAME_REGEX = /^[A-Za-z_]\w*$/

function stripQuotes(value) {
  let start = 0
  let end = value.length
  while (start < end && (value[start] === '"' || value[start] === '\'')) start += 1
  while (end > start && (value[end - 1] === '"' || value[end - 1] === '\'')) end -= 1
  return value.slice(start, end)
}

function writeLine(message = '') {
  process.stdout.write(`${message}\n`)
}

function loadDotEnv() {
  const envPath = resolve(process.cwd(), '.env')
  if (!existsSync(envPath)) return

  const lines = readFileSync(envPath, 'utf8').split(/\r?\n/)
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eqIndex = trimmed.indexOf('=')
    if (eqIndex <= 0) continue

    const key = trimmed.slice(0, eqIndex).trim()
    if (process.env[key] !== undefined) continue

    const rawVal = trimmed.slice(eqIndex + 1).trim()
    process.env[key] = stripQuotes(rawVal)
  }
}

function describeTarget() {
  const url = process.env.TURSO_DATABASE_URL?.trim()
  if (!url) {
    return { isRemote: false, label: 'Local SQLite (data/sikemari.db)' }
  }
  try {
    const parsed = new URL(url)
    return { isRemote: true, label: `Turso Cloud (${parsed.host})` }
  } catch {
    return { isRemote: true, label: 'Turso Cloud (configured URL)' }
  }
}

function readJsonIfExists(filePath) {
  if (!existsSync(filePath)) return undefined
  return JSON.parse(readFileSync(filePath, 'utf8'))
}

async function handleCheck(client, target) {
  const startedAt = Date.now()
  await client.execute('SELECT 1')
  const latencyMs = Date.now() - startedAt

  writeLine(`Target   : ${target.label}`)
  writeLine(`Status   : OK (${latencyMs} ms)`)

  const tablesRes = await client.execute(
    `SELECT name FROM sqlite_master
     WHERE type = 'table'
       AND name NOT LIKE 'sqlite_%'
       AND name NOT LIKE '_litestream_%'
     ORDER BY name ASC`,
  )

  const tableNames = tablesRes.rows
    .map((row) => (typeof row.name === 'string' ? row.name : ''))
    .filter((name) => SAFE_TABLE_NAME_REGEX.test(name))

  if (tableNames.length === 0) {
    writeLine('Tables   : (belum ada tabel)')
    return
  }

  writeLine(`Tables   : ${tableNames.length}`)
  for (const name of tableNames) {
    const countRes = await client.execute(`SELECT COUNT(*) AS count FROM "${name}"`)
    const count = Number(countRes.rows[0]?.count ?? 0)
    writeLine(`  - ${name}: ${count} rows`)
  }
}

async function handleReset(client, db, bootstrap, target, args) {
  const hasConfirm = args.includes('--confirm-reset')
  const hasForceRemote = args.includes('--force-remote')

  if (!hasConfirm || (target.isRemote && !hasForceRemote)) {
    const requiredFlags = target.isRemote
      ? '--confirm-reset --force-remote'
      : '--confirm-reset'
    process.stderr.write(
      `Dibatalkan demi keamanan. Target: ${target.label}\n` +
        `Jalankan ulang dengan flag eksplisit:\n` +
        `  npm run db:reset -- ${requiredFlags}\n`,
    )
    process.exitCode = 1
    return
  }

  writeLine(`Mereset database: ${target.label}...`)
  const dropped = await bootstrap.resetDatabaseTables(client)
  const adminCreated = await bootstrap.seedDefaultAdmin(db)

  writeLine(`Tabel dihapus   : ${dropped.length ? dropped.join(', ') : '(tidak ada)'}`)
  writeLine('Skema si-kemari : 12 tabel berhasil dibuat ulang.')
  writeLine(`Admin default   : ${adminCreated ? 'dibuat' : 'dilewati (sudah ada / DEFAULT_ADMIN_PASSWORD kosong di prod)'}`)
}

async function handleSeed(client, db, bootstrap, target, args) {
  const sourceArg = args.find((arg) => arg.startsWith('--source='))
  const sourceDir = sourceArg
    ? resolve(process.cwd(), sourceArg.slice('--source='.length))
    : resolve(process.cwd(), '../sife003/src/data')

  writeLine(`Menyiapkan skema di: ${target.label}...`)
  await bootstrap.ensureDatabaseTables(client)
  const adminCreated = await bootstrap.seedDefaultAdmin(db)
  writeLine(`Admin default   : ${adminCreated ? 'dibuat' : 'sudah ada / dilewati'}`)

  const schedule = readJsonIfExists(resolve(sourceDir, 'schedule.json'))
  if (!schedule) {
    writeLine(`Seed sife003    : dilewati (schedule.json tidak ditemukan di ${sourceDir})`)
    return
  }

  const attendance = readJsonIfExists(resolve(sourceDir, 'attendance-initial.json'))
  const holidays = readJsonIfExists(resolve(sourceDir, 'holidays.json'))

  const result = await bootstrap.seedFromSife003Data(db, {
    schedule,
    attendance,
    holidays,
  })
  writeLine(`Seed sife003    : selesai (semester=${result.semesterId}, class=${result.classId})`)
}

function ensureRemoteFlag(target, args, commandName) {
  if (target.isRemote && !args.includes('--force-remote')) {
    process.stderr.write(
      `Dibatalkan demi keamanan. Target: ${target.label}\n` +
        `Jalankan ulang dengan flag eksplisit:\n` +
        `  npm run ${commandName} -- --force-remote\n`,
    )
    process.exitCode = 1
    return false
  }
  return true
}

async function handleSeedDemo(client, db, bootstrap, seedDemo, target, args) {
  if (!ensureRemoteFlag(target, args, 'db:seed:demo')) return

  writeLine(`Menyiapkan skema & data simulasi di: ${target.label}...`)
  await bootstrap.ensureDatabaseTables(client)
  const adminCreated = await bootstrap.seedDefaultAdmin(db)
  const summary = await seedDemo.seedDemoData(db)

  writeLine(`Admin default   : ${adminCreated ? 'dibuat' : 'sudah ada / dilewati'}`)
  writeLine('Seed simulasi   : selesai')
  writeLine(`  - semesters          : ${summary.semesters}`)
  writeLine(`  - classes            : ${summary.classes}`)
  writeLine(`  - lecturers          : ${summary.lecturers}`)
  writeLine(`  - courses            : ${summary.courses}`)
  writeLine(`  - schedule_weeks     : ${summary.scheduleWeeks}`)
  writeLine(`  - schedule_items     : ${summary.scheduleItems}`)
  writeLine(`  - agendas            : ${summary.agendas}`)
  writeLine(`  - academic_calendar  : ${summary.calendarEvents}`)
  writeLine(`  - users              : ${summary.users}`)
  writeLine(`  - class_members      : ${summary.classMembers}`)
  writeLine(`  - attendance_sessions: ${summary.attendanceSessions}`)
  writeLine(`  - attendance_records : ${summary.attendanceRecords}`)
  writeLine('')
  writeLine(`Akun demo       : pengurus_demo / ${seedDemo.DEMO_DEFAULT_PASSWORD} (pengurus)`)
  writeLine(`                  241011700001 / ${seedDemo.DEMO_DEFAULT_PASSWORD} (mahasiswa)`)
  writeLine(`Hapus simulasi  : npm run db:clean:demo${target.isRemote ? ' -- --force-remote' : ''}`)
}

async function handleCleanDemo(client, db, bootstrap, seedDemo, target, args) {
  if (!ensureRemoteFlag(target, args, 'db:clean:demo')) return

  writeLine(`Menghapus data simulasi (prefix "demo-") di: ${target.label}...`)
  await bootstrap.ensureDatabaseTables(client)
  const removed = await seedDemo.cleanDemoData(db)

  writeLine('Data simulasi dihapus:')
  writeLine(`  - semesters          : ${removed.semesters}`)
  writeLine(`  - classes            : ${removed.classes}`)
  writeLine(`  - lecturers          : ${removed.lecturers}`)
  writeLine(`  - courses            : ${removed.courses}`)
  writeLine(`  - schedule_weeks     : ${removed.scheduleWeeks}`)
  writeLine(`  - schedule_items     : ${removed.scheduleItems}`)
  writeLine(`  - agendas            : ${removed.agendas}`)
  writeLine(`  - academic_calendar  : ${removed.calendarEvents}`)
  writeLine(`  - users              : ${removed.users}`)
  writeLine(`  - class_members      : ${removed.classMembers}`)
  writeLine(`  - attendance_sessions: ${removed.attendanceSessions}`)
  writeLine(`  - attendance_records : ${removed.attendanceRecords}`)
}

async function main() {
  loadDotEnv()
  const [command = 'check', ...args] = process.argv.slice(2)

  if (!['check', 'reset', 'seed', 'seed-demo', 'clean-demo'].includes(command)) {
    process.stderr.write(
      `Perintah tidak dikenal: "${command}". Gunakan: check | reset | seed | seed-demo | clean-demo\n`,
    )
    process.exitCode = 1
    return
  }

  const jiti = createJiti(import.meta.url, {
    alias: {
      '#shared': resolve(process.cwd(), 'shared'),
    },
  })

  const clientMod = await jiti.import(resolve(process.cwd(), 'server/database/client.ts'))
  const bootstrap = await jiti.import(resolve(process.cwd(), 'server/database/bootstrap.ts'))
  const seedDemo = await jiti.import(resolve(process.cwd(), 'server/database/seed-demo.ts'))

  const target = describeTarget()
  const client = clientMod.getLibsqlClient()
  const db = clientMod.getDb()

  try {
    if (command === 'check') {
      await handleCheck(client, target)
    } else if (command === 'reset') {
      await handleReset(client, db, bootstrap, target, args)
    } else if (command === 'seed-demo') {
      await handleSeedDemo(client, db, bootstrap, seedDemo, target, args)
    } else if (command === 'clean-demo') {
      await handleCleanDemo(client, db, bootstrap, seedDemo, target, args)
    } else {
      await handleSeed(client, db, bootstrap, target, args)
    }
  } finally {
    client.close()
  }
}

await main()
