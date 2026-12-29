// @vitest-environment node
import { createClient } from '@libsql/client'
import { describe, expect, it, vi } from 'vitest'
import { createDbFromClient } from '../../../server/database/client'
import { ensureDatabaseTables, seedDefaultAdmin } from '../../../server/database/bootstrap'
import { classMembers, classes, semesters, users } from '../../../server/database/schema'
import {
  authenticateUser,
  changeUserPassword,
  clearUserMentariToken,
  getUserMentariToken,
  getUserSessionData,
  saveUserMentariToken,
  updateUserProfileData,
} from '../../../server/services/auth.service'
import { hashPassword } from '../../../server/utils/password'

function makeFakeJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const body = btoa(JSON.stringify(payload))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
  return `${header}.${body}.sig`
}

async function setupSeededDb() {
  const client = createClient({ url: ':memory:' })
  const db = createDbFromClient(client)
  await ensureDatabaseTables(client)
  await seedDefaultAdmin(db, 'AdminPass123!')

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

  const studentHash = await hashPassword('251011700310')
  await db.insert(users).values({
    id: 'stu-1',
    username: '251011700310',
    passwordHash: studentHash,
    fullName: 'ADAM LUBIS',
    nim: '251011700310',
    role: 'student',
  })
  await db.insert(classMembers).values({
    id: 'mem-1',
    classId: 'cls-1',
    userId: 'stu-1',
    memberRole: 'pengurus',
    isGuest: false,
  })

  return { client, db }
}

describe('server/services/auth.service', () => {
  const jwtSecret = 'test-jwt-secret-for-auth-service-32chars'
  const encryptionKey = 'test-encryption-key-for-auth-service'

  it('authenticates superadmin and pengurus student, and rejects bad credentials or Turnstile', async () => {
    const { client, db } = await setupSeededDb()

    const failTurnstile = await authenticateUser(
      db,
      { username: 'admin', password: 'AdminPass123!' },
      {
        jwtSecret,
        turnstileSecretKey: 'cf-secret',
        fetchFn: vi.fn().mockResolvedValue({ ok: true, json: async () => ({ success: false }) }),
      },
    )
    expect(failTurnstile.ok).toBe(false)
    if (!failTurnstile.ok) expect(failTurnstile.statusCode).toBe(400)

    const notFound = await authenticateUser(
      db,
      { username: 'ghost', password: 'password' },
      { jwtSecret },
    )
    expect(notFound.ok).toBe(false)
    if (!notFound.ok) expect(notFound.statusCode).toBe(401)

    const wrongPass = await authenticateUser(
      db,
      { username: 'admin', password: 'wrong' },
      { jwtSecret },
    )
    expect(wrongPass.ok).toBe(false)
    if (!wrongPass.ok) expect(wrongPass.statusCode).toBe(401)

    const adminOk = await authenticateUser(
      db,
      { username: 'ADMIN', password: 'AdminPass123!' },
      { jwtSecret },
    )
    expect(adminOk.ok).toBe(true)
    if (adminOk.ok) {
      expect(adminOk.user.role).toBe('superadmin')
      expect('passwordHash' in adminOk.user).toBe(false)
    }

    const stuOk = await authenticateUser(
      db,
      { username: '251011700310', password: '251011700310' },
      { jwtSecret },
    )
    expect(stuOk.ok).toBe(true)
    if (stuOk.ok) {
      expect(stuOk.memberships).toHaveLength(1)
      expect(stuOk.memberships[0]?.memberRole).toBe('pengurus')
    }

    expect(await getUserSessionData(db, 'missing')).toBeNull()
    expect((await getUserSessionData(db, 'stu-1'))?.user.nim).toBe('251011700310')

    client.close()
  })

  it('changes password and updates user profile safely', async () => {
    const { client, db } = await setupSeededDb()

    expect((await changeUserPassword(db, 'missing', 'a', 'b')).ok).toBe(false)
    expect((await changeUserPassword(db, 'stu-1', 'wrong', 'NewPass123!')).ok).toBe(false)
    expect((await changeUserPassword(db, 'stu-1', '251011700310', 'NewPass123!')).ok).toBe(true)

    const loginNew = await authenticateUser(
      db,
      { username: '251011700310', password: 'NewPass123!' },
      { jwtSecret },
    )
    expect(loginNew.ok).toBe(true)

    const updated = await updateUserProfileData(db, 'stu-1', {
      fullName: 'ADAM B. LUBIS',
      phone: '0812-3456-7890',
    })
    expect(updated?.fullName).toBe('ADAM B. LUBIS')
    expect(updated?.phone).toBe('6281234567890')

    const clearedPhone = await updateUserProfileData(db, 'stu-1', { phone: '  ' })
    expect(clearedPhone?.phone).toBeNull()

    expect(await updateUserProfileData(db, 'missing', { fullName: 'X' })).toBeNull()
    client.close()
  })

  it('saves, decrypts, and clears Mentari token using AES-256-GCM', async () => {
    const { client, db } = await setupSeededDb()
    const mentariJwt = makeFakeJwt({
      username: '251011700310',
      fullname: 'ADAM LUBIS',
      role: 'MAHASISWA',
      exp: 1999999999,
    })

    const bad = await saveUserMentariToken(db, 'stu-1', 'not-a-valid-token', encryptionKey)
    expect(bad.ok).toBe(false)

    expect(await getUserMentariToken(db, 'stu-1', encryptionKey)).toBeNull()

    const saved = await saveUserMentariToken(db, 'stu-1', mentariJwt, encryptionKey)
    expect(saved.ok).toBe(true)
    if (saved.ok) {
      expect(saved.nim).toBe('251011700310')
    }

    const fetched = await getUserMentariToken(db, 'stu-1', encryptionKey)
    expect(fetched?.token).toBe(mentariJwt)

    await clearUserMentariToken(db, 'stu-1')
    expect(await getUserMentariToken(db, 'stu-1', encryptionKey)).toBeNull()

    client.close()
  })
})
