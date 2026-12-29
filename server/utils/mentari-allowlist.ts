const ALLOWED_MENTARI_PATTERNS: RegExp[] = [
  /^user-course$/,
  /^user-course\/[A-Za-z0-9_-]{3,80}$/,
  /^forum\/topic\/[A-Za-z0-9_-]{1,80}$/,
  /^forum\/reply\/[A-Za-z0-9_-]{1,80}$/,
]

export interface MentariPathValidation {
  valid: boolean
  normalizedPath: string
  reason?: string
}

function hasForbiddenChar(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.codePointAt(i) ?? 0
    if (code <= 0x1f || code === 0x7f || value[i] === '\\') {
      return true
    }
  }
  return false
}

function trimSlashes(value: string): string {
  let start = 0
  let end = value.length
  while (start < end && value[start] === '/') start += 1
  while (end > start && value[end - 1] === '/') end -= 1
  return value.slice(start, end)
}

export function validateMentariPath(rawPath: string | null | undefined): MentariPathValidation {
  if (!rawPath || typeof rawPath !== 'string') {
    return { valid: false, normalizedPath: '', reason: 'Path wajib diisi.' }
  }

  const trimmed = rawPath.trim()
  if (hasForbiddenChar(trimmed)) {
    return { valid: false, normalizedPath: '', reason: 'Karakter tidak diizinkan dalam path.' }
  }
  if (trimmed.includes('://') || trimmed.includes('..') || trimmed.includes('?') || trimmed.includes('#')) {
    return { valid: false, normalizedPath: '', reason: 'Path mengandung segmen berbahaya.' }
  }

  const normalized = trimSlashes(trimmed)
  const allowed = ALLOWED_MENTARI_PATTERNS.some((pattern) => pattern.test(normalized))

  if (!allowed) {
    return {
      valid: false,
      normalizedPath: '',
      reason: 'Endpoint Mentari tidak masuk daftar allowlist.',
    }
  }

  return { valid: true, normalizedPath: normalized }
}
