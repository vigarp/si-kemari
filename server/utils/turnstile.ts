const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

export interface TurnstileResult {
  success: boolean
  message?: string
}

export async function verifyTurnstileToken(
  token: string | null | undefined,
  secretKey: string | null | undefined,
  clientIp?: string | null,
  fetchFn: typeof fetch = fetch,
): Promise<TurnstileResult> {
  if (!secretKey) {
    return { success: true }
  }

  if (!token || !token.trim()) {
    return {
      success: false,
      message: 'Verifikasi keamanan (Turnstile) wajib diselesaikan sebelum masuk.',
    }
  }

  try {
    const body = new URLSearchParams()
    body.set('secret', secretKey)
    body.set('response', token.trim())
    if (clientIp) {
      body.set('remoteip', clientIp)
    }

    const res = await fetchFn(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      body,
    })

    if (!res.ok) {
      return {
        success: false,
        message: 'Server verifikasi Cloudflare Turnstile mengembalikan galat.',
      }
    }

    const outcome = (await res.json()) as { success?: boolean }
    if (outcome.success) {
      return { success: true }
    }

    return {
      success: false,
      message: 'Verifikasi bot Cloudflare gagal atau kedaluwarsa. Silakan ulangi verifikasi.',
    }
  } catch {
    return {
      success: false,
      message: 'Gagal memverifikasi Turnstile ke server Cloudflare.',
    }
  }
}
