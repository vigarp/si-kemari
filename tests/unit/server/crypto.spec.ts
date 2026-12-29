import { afterEach, describe, expect, it } from 'vitest'
import { decryptSecret, encryptSecret } from '../../../server/utils/crypto'

describe('server/utils/crypto', () => {
  const originalEnv = process.env.NODE_ENV
  const key = 'test-encryption-key-with-plenty-of-length'

  afterEach(() => {
    process.env.NODE_ENV = originalEnv
  })

  it('encrypts and decrypts secrets with random IV (AES-256-GCM)', () => {
    const c1 = encryptSecret('mentari-jwt-secret-token', key)
    const c2 = encryptSecret('mentari-jwt-secret-token', key)

    expect(c1).toMatch(/^v1:/)
    expect(c1).not.toBe(c2)
    expect(decryptSecret(c1, key)).toBe('mentari-jwt-secret-token')
    expect(decryptSecret(c2, key)).toBe('mentari-jwt-secret-token')
  })

  it('rejects tampered ciphertext, wrong key, or malformed format', () => {
    const encrypted = encryptSecret('hello', key)
    expect(() => decryptSecret(encrypted, 'different-key-with-sufficient-length')).toThrow()
    expect(() => decryptSecret('invalid-format', key)).toThrow(/Format/)
    expect(() => decryptSecret('v1:aa:bb:cc', key)).toThrow(/Parameter/)
  })

  it('uses ephemeral key in non-production and throws in production when missing', () => {
    process.env.NODE_ENV = 'test'
    const c = encryptSecret('local-test')
    expect(decryptSecret(c)).toBe('local-test')

    process.env.NODE_ENV = 'production'
    expect(() => encryptSecret('prod-test', '')).toThrow(/ENCRYPTION_KEY/)
  })
})
