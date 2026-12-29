import type { UserMembership, UserProfile } from '#shared/types/domain'
import { parseMentariAuth } from '#shared/utils/mentari-parser'
import { normalizeWhatsAppNumber } from '#shared/utils/phone'
import type { AppDatabase } from '../database/client'
import {
  findUserById,
  findUserByLogin,
  listUserMemberships,
  updateUserMentariToken,
  updateUserPasswordHash,
  updateUserProfile,
  type UserRow,
} from '../repositories/user.repo'
import { decryptSecret, encryptSecret } from '../utils/crypto'
import { signSessionToken } from '../utils/jwt'
import { hashPassword, verifyPassword } from '../utils/password'
import { verifyTurnstileToken } from '../utils/turnstile'

export function toUserProfile(row: UserRow): UserProfile {
  return {
    id: row.id,
    username: row.username,
    fullName: row.fullName,
    nim: row.nim,
    phone: row.phone,
    role: row.role,
    hasMentariToken: Boolean(row.encryptedMentariToken),
    mentariTokenUpdatedAt: row.mentariTokenUpdatedAt,
  }
}

export interface AuthenticateOptions {
  jwtSecret?: string
  turnstileSecretKey?: string
  clientIp?: string | null
  fetchFn?: typeof fetch
}

export type AuthenticateResult =
  | {
      ok: true
      token: string
      user: UserProfile
      memberships: UserMembership[]
    }
  | {
      ok: false
      statusCode: number
      message: string
    }

export async function authenticateUser(
  db: AppDatabase,
  input: { username: string; password: string; turnstileToken?: string },
  opts: AuthenticateOptions = {},
): Promise<AuthenticateResult> {
  const turnstile = await verifyTurnstileToken(
    input.turnstileToken,
    opts.turnstileSecretKey,
    opts.clientIp,
    opts.fetchFn,
  )
  if (!turnstile.success) {
    return {
      ok: false,
      statusCode: 400,
      message: turnstile.message ?? 'Verifikasi keamanan gagal.',
    }
  }

  const user = await findUserByLogin(db, input.username)
  if (!user) {
    return {
      ok: false,
      statusCode: 401,
      message: 'Akun atau NIM tidak terdaftar.',
    }
  }

  const passwordValid = await verifyPassword(input.password, user.passwordHash)
  if (!passwordValid) {
    return {
      ok: false,
      statusCode: 401,
      message: 'Username/NIM atau kata sandi salah.',
    }
  }

  const memberships = await listUserMemberships(db, user.id)
  const isAdmin =
    user.role === 'superadmin' ||
    user.role === 'pengurus' ||
    memberships.some((m) => m.memberRole === 'pengurus')

  const token = await signSessionToken(
    {
      sub: user.id,
      username: user.username,
      fullName: user.fullName,
      nim: user.nim,
      role: user.role,
      isAdmin,
    },
    opts.jwtSecret,
  )

  return {
    ok: true,
    token,
    user: toUserProfile(user),
    memberships,
  }
}

export async function getUserSessionData(
  db: AppDatabase,
  userId: string,
): Promise<{ user: UserProfile; memberships: UserMembership[] } | null> {
  const row = await findUserById(db, userId)
  if (!row) return null
  const memberships = await listUserMemberships(db, userId)
  return { user: toUserProfile(row), memberships }
}

export async function changeUserPassword(
  db: AppDatabase,
  userId: string,
  oldPassword: string,
  newPassword: string,
): Promise<{ ok: true } | { ok: false; statusCode: number; message: string }> {
  const user = await findUserById(db, userId)
  if (!user) {
    return { ok: false, statusCode: 404, message: 'Pengguna tidak ditemukan.' }
  }

  const match = await verifyPassword(oldPassword, user.passwordHash)
  if (!match) {
    return { ok: false, statusCode: 400, message: 'Kata sandi lama tidak sesuai.' }
  }

  const newHash = await hashPassword(newPassword)
  await updateUserPasswordHash(db, userId, newHash)
  return { ok: true }
}

export async function updateUserProfileData(
  db: AppDatabase,
  userId: string,
  patch: { fullName?: string; phone?: string | null },
): Promise<UserProfile | null> {
  let normalizedPhone = patch.phone
  if (typeof patch.phone === 'string') {
    normalizedPhone = patch.phone.trim() ? normalizeWhatsAppNumber(patch.phone) : null
  }
  const updated = await updateUserProfile(db, userId, {
    fullName: patch.fullName,
    phone: normalizedPhone,
  })
  return updated ? toUserProfile(updated) : null
}

export async function saveUserMentariToken(
  db: AppDatabase,
  userId: string,
  rawInput: string,
  encryptionKey?: string,
): Promise<
  | { ok: true; nim: string; fullName: string; exp: number | null; updatedAt: string | null }
  | { ok: false; statusCode: number; message: string }
> {
  const parsed = parseMentariAuth(rawInput)
  if (!parsed.valid || !parsed.token) {
    return {
      ok: false,
      statusCode: 400,
      message: 'Token Mentari tidak valid atau format tidak dikenali.',
    }
  }

  const encrypted = encryptSecret(parsed.token, encryptionKey)
  const updatedAt = await updateUserMentariToken(db, userId, encrypted)
  return {
    ok: true,
    nim: parsed.nim,
    fullName: parsed.fullName,
    exp: parsed.exp,
    updatedAt,
  }
}

export async function getUserMentariToken(
  db: AppDatabase,
  userId: string,
  encryptionKey?: string,
): Promise<{ token: string; updatedAt: string | null } | null> {
  const user = await findUserById(db, userId)
  if (!user?.encryptedMentariToken) return null

  const token = decryptSecret(user.encryptedMentariToken, encryptionKey)
  return {
    token,
    updatedAt: user.mentariTokenUpdatedAt,
  }
}

export async function clearUserMentariToken(db: AppDatabase, userId: string): Promise<void> {
  await updateUserMentariToken(db, userId, null)
}
