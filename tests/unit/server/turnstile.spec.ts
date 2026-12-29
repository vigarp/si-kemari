import { describe, expect, it, vi } from 'vitest'
import { verifyTurnstileToken } from '../../../server/utils/turnstile'

describe('server/utils/turnstile', () => {
  it('bypasses verification when no secret key is configured', async () => {
    expect(await verifyTurnstileToken(undefined, '')).toEqual({ success: true })
  })

  it('rejects missing token when secret key is configured', async () => {
    const res = await verifyTurnstileToken('', 'secret')
    expect(res.success).toBe(false)
  })

  it('verifies success, failure, non-OK HTTP, and network errors', async () => {
    const okFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    })
    expect(await verifyTurnstileToken('tok', 'sec', '127.0.0.1', okFetch)).toEqual({
      success: true,
    })
    expect(okFetch).toHaveBeenCalledTimes(1)

    const failFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: false }),
    })
    expect((await verifyTurnstileToken('tok', 'sec', null, failFetch)).success).toBe(false)

    const httpErrFetch = vi.fn().mockResolvedValue({ ok: false })
    expect((await verifyTurnstileToken('tok', 'sec', null, httpErrFetch)).success).toBe(false)

    const throwFetch = vi.fn().mockRejectedValue(new Error('network'))
    expect((await verifyTurnstileToken('tok', 'sec', null, throwFetch)).success).toBe(false)
  })
})
