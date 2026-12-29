import type { H3Event } from 'h3'
import type { ZodType, ZodTypeDef } from 'zod'

export function parseNumericIdParam(event: H3Event, name = 'id'): number {
  const raw = getRouterParam(event, name)
  const parsed = raw ? Number.parseInt(raw, 10) : Number.NaN
  if (!Number.isInteger(parsed) || parsed <= 0 || String(parsed) !== String(raw)) {
    throw createError({
      statusCode: 400,
      statusMessage: `Parameter ${name} harus berupa angka bulat positif.`,
    })
  }
  return parsed
}

export function parseStringIdParam(event: H3Event, name = 'id'): string {
  const raw = getRouterParam(event, name)?.trim()
  if (!raw || raw.length > 128) {
    throw createError({
      statusCode: 400,
      statusMessage: `Parameter ${name} tidak valid.`,
    })
  }
  return raw
}

export async function parseBodyWithSchema<T>(
  event: H3Event,
  schema: ZodType<T, ZodTypeDef, unknown>,
): Promise<T> {
  const rawBody = await readBody(event)
  const parsed = schema.safeParse(rawBody ?? {})

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]
    throw createError({
      statusCode: 400,
      statusMessage: firstIssue?.message ?? 'Data input tidak valid.',
    })
  }

  return parsed.data
}

export function getClientIp(event: H3Event): string | null {
  const forwarded = getHeader(event, 'x-forwarded-for')
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim()
    if (first) return first
  }

  const realIp = getHeader(event, 'x-real-ip')?.trim()
  if (realIp) return realIp

  return event.node?.req.socket?.remoteAddress ?? null
}
