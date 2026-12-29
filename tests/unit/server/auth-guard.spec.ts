// @vitest-environment node
import { IncomingMessage, ServerResponse } from 'node:http'
import { Socket } from 'node:net'
import * as h3 from 'h3'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import {
  clearSessionCookie,
  getSessionFromEvent,
  requireAdmin,
  requireAuth,
  setSessionCookie,
} from '../../../server/utils/auth-guard'
import {
  getClientIp,
  parseBodyWithSchema,
  parseNumericIdParam,
  parseStringIdParam,
} from '../../../server/utils/http'
import { signSessionToken } from '../../../server/utils/jwt'

function makeEvent(headers: Record<string, string> = {}, body?: string) {
  const socket = new Socket()
  Object.defineProperty(socket, 'remoteAddress', { value: '10.0.0.9' })
  const req = new IncomingMessage(socket)
  req.method = body !== undefined ? 'POST' : 'GET'
  req.url = '/api/test'
  req.headers = { 'content-type': 'application/json', ...headers }
  if (body !== undefined) {
    req.headers['content-length'] = String(Buffer.byteLength(body))
    req.push(body)
    req.push(null)
  }
  const res = new ServerResponse(req)
  return h3.createEvent(req, res)
}

describe('server/utils/auth-guard & http', () => {
  const secret = 'test-guard-secret-key-at-least-32-chars'

  beforeAll(() => {
    vi.stubGlobal('createError', h3.createError)
    vi.stubGlobal('deleteCookie', h3.deleteCookie)
    vi.stubGlobal('getCookie', h3.getCookie)
    vi.stubGlobal('getHeader', h3.getHeader)
    vi.stubGlobal('getRouterParam', h3.getRouterParam)
    vi.stubGlobal('readBody', h3.readBody)
    vi.stubGlobal('setCookie', h3.setCookie)
  })

  afterAll(() => {
    vi.unstubAllGlobals()
  })

  it('sets, reads, and clears session cookie and supports Bearer fallback', async () => {
    const token = await signSessionToken(
      {
        sub: 'u1',
        username: 'admin',
        fullName: 'Admin',
        nim: null,
        role: 'superadmin',
        isAdmin: true,
      },
      secret,
    )

    const setEvt = makeEvent()
    setSessionCookie(setEvt, token)
    const setHeader = setEvt.node.res.getHeader('set-cookie')
    expect(String(setHeader)).toContain('sikemari_session=')
    expect(String(setHeader)).toContain('HttpOnly')

    const clearEvt = makeEvent()
    clearSessionCookie(clearEvt)
    expect(String(clearEvt.node.res.getHeader('set-cookie'))).toContain('Max-Age=0')

    const cookieEvt = makeEvent({ cookie: `sikemari_session=${token}` })
    expect((await requireAdmin(cookieEvt, secret)).role).toBe('superadmin')

    const bearerEvt = makeEvent({ authorization: `Bearer ${token}` })
    expect((await getSessionFromEvent(bearerEvt, secret))?.sub).toBe('u1')

    const anonEvt = makeEvent()
    expect(await getSessionFromEvent(anonEvt, secret)).toBeNull()
    await expect(requireAuth(anonEvt, secret)).rejects.toMatchObject({ statusCode: 401 })

    const stuToken = await signSessionToken(
      {
        sub: 's1',
        username: '25101',
        fullName: 'Student',
        nim: '25101',
        role: 'student',
        isAdmin: false,
      },
      secret,
    )
    const stuEvt = makeEvent({ authorization: `Bearer ${stuToken}` })
    await expect(requireAdmin(stuEvt, secret)).rejects.toMatchObject({ statusCode: 403 })
  })

  it('parses body with Zod schema, route params, and resolves client IP', async () => {
    const schema = z.object({ name: z.string().min(2) })
    const validEvt = makeEvent({}, JSON.stringify({ name: 'Budi' }))
    expect(await parseBodyWithSchema(validEvt, schema)).toEqual({ name: 'Budi' })

    const invalidEvt = makeEvent({}, JSON.stringify({ name: '' }))
    await expect(parseBodyWithSchema(invalidEvt, schema)).rejects.toMatchObject({ statusCode: 400 })

    expect(getClientIp(makeEvent({ 'x-forwarded-for': '1.2.3.4, 5.6.7.8' }))).toBe('1.2.3.4')
    expect(getClientIp(makeEvent({ 'x-real-ip': '9.8.7.6' }))).toBe('9.8.7.6')
    expect(getClientIp(makeEvent())).toBe('10.0.0.9')

    const idEvt = makeEvent()
    idEvt.context.params = { id: '42' }
    expect(parseNumericIdParam(idEvt)).toBe(42)

    const badIdEvt = makeEvent()
    badIdEvt.context.params = { id: '12abc' }
    expect(() => parseNumericIdParam(badIdEvt)).toThrow()

    const strEvt = makeEvent()
    strEvt.context.params = { id: 'cls-03sife003' }
    expect(parseStringIdParam(strEvt)).toBe('cls-03sife003')

    const badStrEvt = makeEvent()
    badStrEvt.context.params = { id: '  ' }
    expect(() => parseStringIdParam(badStrEvt)).toThrow()
  })
})
