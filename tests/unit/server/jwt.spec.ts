import { afterEach, describe, expect, it } from 'vitest'
import { signSessionToken, verifySessionToken } from '../../../server/utils/jwt'

describe('server/utils/jwt', () => {
  const originalEnv = process.env.NODE_ENV
  const secret = 'this-is-a-test-jwt-secret-key-32-chars'

  afterEach(() => {
    process.env.NODE_ENV = originalEnv
  })

  it('signs and verifies a valid session JWT', async () => {
    const token = await signSessionToken(
      {
        sub: 'user-1',
        username: '251011700310',
        fullName: 'ADAM LUBIS',
        nim: '251011700310',
        role: 'student',
        isAdmin: false,
      },
      secret,
    )

    const verified = await verifySessionToken(token, secret)
    expect(verified).toEqual({
      sub: 'user-1',
      username: '251011700310',
      fullName: 'ADAM LUBIS',
      nim: '251011700310',
      role: 'student',
      isAdmin: false,
    })

    expect(await verifySessionToken(token, 'another-secret-key-that-does-not-match')).toBeNull()
    expect(await verifySessionToken(null, secret)).toBeNull()
    expect(await verifySessionToken('bad.token', secret)).toBeNull()
  })

  it('uses ephemeral key in dev/test and throws in production if missing', async () => {
    process.env.NODE_ENV = 'test'
    const token = await signSessionToken({
      sub: 'admin-1',
      username: 'admin',
      fullName: 'Admin',
      nim: null,
      role: 'superadmin',
      isAdmin: true,
    })
    expect((await verifySessionToken(token))?.role).toBe('superadmin')

    process.env.NODE_ENV = 'production'
    await expect(
      signSessionToken({
        sub: 'admin-1',
        username: 'admin',
        fullName: 'Admin',
        nim: null,
        role: 'superadmin',
        isAdmin: true,
      }, ''),
    ).rejects.toThrow(/JWT_SECRET/)
  })
})
