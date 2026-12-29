import { randomBytes } from 'node:crypto'
import { SignJWT, jwtVerify } from 'jose'
import type { SessionJwtPayload, UserRole } from '#shared/types/domain'

const TOKEN_ISSUER = 'si-kemari'
const TOKEN_AUDIENCE = 'si-kemari-app'
const TOKEN_EXPIRATION = '7d'

let ephemeralDevSecret: Uint8Array | null = null

function resolveSecretBytes(explicitSecret?: string): Uint8Array {
  const raw = explicitSecret ?? process.env.JWT_SECRET ?? ''
  if (raw.length >= 16) {
    return new TextEncoder().encode(raw)
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET wajib dikonfigurasi (minimal 16 karakter) di lingkungan produksi.')
  }

  if (!ephemeralDevSecret) {
    ephemeralDevSecret = randomBytes(32)
  }
  return ephemeralDevSecret
}

export async function signSessionToken(
  payload: SessionJwtPayload,
  secret?: string,
): Promise<string> {
  const key = resolveSecretBytes(secret)
  return new SignJWT({
    username: payload.username,
    fullName: payload.fullName,
    nim: payload.nim,
    role: payload.role,
    isAdmin: payload.isAdmin,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setIssuer(TOKEN_ISSUER)
    .setAudience(TOKEN_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(TOKEN_EXPIRATION)
    .sign(key)
}

function isValidRole(value: unknown): value is UserRole {
  return value === 'superadmin' || value === 'pengurus' || value === 'student'
}

export async function verifySessionToken(
  token: string | null | undefined,
  secret?: string,
): Promise<SessionJwtPayload | null> {
  if (!token || typeof token !== 'string') return null

  try {
    const key = resolveSecretBytes(secret)
    const { payload } = await jwtVerify(token, key, {
      issuer: TOKEN_ISSUER,
      audience: TOKEN_AUDIENCE,
      algorithms: ['HS256'],
    })

    if (
      typeof payload.sub !== 'string' ||
      typeof payload.username !== 'string' ||
      typeof payload.fullName !== 'string' ||
      !isValidRole(payload.role)
    ) {
      return null
    }

    return {
      sub: payload.sub,
      username: payload.username,
      fullName: payload.fullName,
      nim: typeof payload.nim === 'string' ? payload.nim : null,
      role: payload.role,
      isAdmin: Boolean(payload.isAdmin),
    }
  } catch {
    return null
  }
}
