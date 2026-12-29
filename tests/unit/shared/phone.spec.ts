import { describe, expect, it } from 'vitest'
import { getWhatsAppLink, normalizeWhatsAppNumber } from '#shared/utils/phone'

describe('shared/utils/phone', () => {
  it('normalizes Indonesian mobile phone formats to 628...', () => {
    expect(normalizeWhatsAppNumber('0812-3456-7890')).toBe('6281234567890')
    expect(normalizeWhatsAppNumber('+62 812 3456 7890')).toBe('6281234567890')
    expect(normalizeWhatsAppNumber('81234567890')).toBe('6281234567890')
    expect(normalizeWhatsAppNumber('6281234567890')).toBe('6281234567890')
  })

  it('returns null for invalid numbers', () => {
    expect(normalizeWhatsAppNumber('')).toBeNull()
    expect(normalizeWhatsAppNumber(null)).toBeNull()
    expect(normalizeWhatsAppNumber('12345')).toBeNull()
    expect(normalizeWhatsAppNumber('622112345678')).toBeNull()
    expect(normalizeWhatsAppNumber('0211234567')).toBeNull()
  })

  it('builds wa.me links with optional encoded message', () => {
    expect(getWhatsAppLink('081234567890')).toBe('https://wa.me/6281234567890')
    expect(getWhatsAppLink('081234567890', 'Halo kelas!')).toBe(
      'https://wa.me/6281234567890?text=Halo%20kelas!',
    )
    expect(getWhatsAppLink('invalid', 'Halo')).toBeNull()
  })
})
