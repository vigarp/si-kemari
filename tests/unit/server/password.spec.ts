import { describe, expect, it } from 'vitest'
import { hashPassword, verifyPassword } from '../../../server/utils/password'

describe('server/utils/password', () => {
  it('hashes and verifies passwords correctly', async () => {
    const hash = await hashPassword('S3cret!Pass')
    expect(hash).not.toBe('S3cret!Pass')
    expect(await verifyPassword('S3cret!Pass', hash)).toBe(true)
    expect(await verifyPassword('wrong-password', hash)).toBe(false)
  })
})
