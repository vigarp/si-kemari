import { describe, expect, it } from 'vitest'
import { formatTimeAgo } from '#shared/utils/time-ago'

describe('shared/utils/time-ago', () => {
  const now = new Date('2026-12-29T12:00:00Z')

  it('formats relative Indonesian time buckets deterministically', () => {
    expect(formatTimeAgo(null, now)).toBe('')
    expect(formatTimeAgo('invalid', now)).toBe('')
    expect(formatTimeAgo('2026-12-29T12:05:00Z', now)).toBe('baru saja')
    expect(formatTimeAgo('2026-12-29T11:59:30Z', now)).toBe('baru saja')
    expect(formatTimeAgo('2026-12-29T11:50:00Z', now)).toBe('10 menit lalu')
    expect(formatTimeAgo('2026-12-29T09:00:00Z', now)).toBe('3 jam lalu')
    expect(formatTimeAgo('2026-12-24T12:00:00Z', now)).toBe('5 hari lalu')
    expect(formatTimeAgo('2026-10-29T12:00:00Z', now)).toBe('2 bulan lalu')
    expect(formatTimeAgo('2024-12-29T12:00:00Z', now)).toBe('2 tahun lalu')
  })
})
