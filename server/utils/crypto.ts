import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 12
const AUTH_TAG_LENGTH = 16
const FORMAT_VERSION = 'v1'

let ephemeralDevKey: Buffer | null = null

function deriveKey(rawKey?: string): Buffer {
  const keySource = rawKey ?? process.env.ENCRYPTION_KEY ?? ''

  if (keySource.length >= 16) {
    return createHash('sha256').update(keySource, 'utf8').digest()
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'ENCRYPTION_KEY wajib dikonfigurasi (minimal 16 karakter) di lingkungan produksi.',
    )
  }

  if (!ephemeralDevKey) {
    ephemeralDevKey = randomBytes(32)
  }
  return ephemeralDevKey
}

export function encryptSecret(plaintext: string, rawKey?: string): string {
  const key = deriveKey(rawKey)
  const iv = randomBytes(IV_LENGTH)
  const cipher = createCipheriv(ALGORITHM, key, iv, { authTagLength: AUTH_TAG_LENGTH })
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const authTag = cipher.getAuthTag()

  return [
    FORMAT_VERSION,
    iv.toString('base64url'),
    authTag.toString('base64url'),
    encrypted.toString('base64url'),
  ].join(':')
}

export function decryptSecret(ciphertext: string, rawKey?: string): string {
  const parts = ciphertext.split(':')
  if (parts.length !== 4 || parts[0] !== FORMAT_VERSION) {
    throw new Error('Format data terenkripsi tidak valid.')
  }

  const key = deriveKey(rawKey)
  const iv = Buffer.from(parts[1]!, 'base64url')
  const authTag = Buffer.from(parts[2]!, 'base64url')
  const encrypted = Buffer.from(parts[3]!, 'base64url')

  if (iv.length !== IV_LENGTH || authTag.length !== AUTH_TAG_LENGTH) {
    throw new Error('Parameter enkripsi tidak valid.')
  }

  const decipher = createDecipheriv(ALGORITHM, key, iv, { authTagLength: AUTH_TAG_LENGTH })
  decipher.setAuthTag(authTag)
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()])
  return decrypted.toString('utf8')
}
