import type { H3Event } from 'h3'
import type { SessionJwtPayload } from '#shared/types/domain'
import { verifySessionToken } from './jwt'

export const SESSION_COOKIE_NAME = 'sikemari_session'
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7

export function setSessionCookie(event: H3Event, token: string): void {
  setCookie(event, SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  })
}

export function clearSessionCookie(event: H3Event): void {
  deleteCookie(event, SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  })
}

export async function getSessionFromEvent(
  event: H3Event,
  secret?: string,
): Promise<SessionJwtPayload | null> {
  const cookieToken = getCookie(event, SESSION_COOKIE_NAME)
  if (cookieToken) {
    return verifySessionToken(cookieToken, secret)
  }

  const authHeader = getHeader(event, 'authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return null
  }
  const bearerToken = authHeader.slice(7).trim()
  return verifySessionToken(bearerToken, secret)
}

export async function requireAuth(
  event: H3Event,
  secret?: string,
): Promise<SessionJwtPayload> {
  const session = await getSessionFromEvent(event, secret)
  if (!session) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Akses ditolak: Silakan masuk terlebih dahulu.',
    })
  }
  return session
}

export async function requireAdmin(
  event: H3Event,
  secret?: string,
): Promise<SessionJwtPayload> {
  const session = await requireAuth(event, secret)
  const allowed =
    session.isAdmin || session.role === 'superadmin' || session.role === 'pengurus'

  if (!allowed) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Akses ditolak: Hanya pengurus atau administrator yang diizinkan.',
    })
  }
  return session
}
