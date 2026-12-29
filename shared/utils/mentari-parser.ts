export interface ParsedMentariAuth {
  token: string
  nim: string
  fullName: string
  role: string
  exp: number | null
  valid: boolean
}

export interface MentariCourseLike {
  sks?: number
  jml_sks?: number
  coursename?: string
  nama_mata_kuliah?: string
  nama?: string
  id_mata_kuliah?: string
  kode?: string
  kode_course?: string
}

function extractTokenFromStorageJson(text: string): string {
  if (!text.startsWith('[') && !text.startsWith('{')) return text
  try {
    const parsed: unknown = JSON.parse(text)
    if (Array.isArray(parsed)) {
      const mhs = parsed.find(
        (item): item is { role?: string; token?: string } =>
          typeof item === 'object' &&
          item !== null &&
          (item as { role?: string }).role === 'MAHASISWA' &&
          typeof (item as { token?: string }).token === 'string',
      )
      const fallback = parsed.find(
        (item): item is { token?: string } =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as { token?: string }).token === 'string',
      )
      const token = mhs?.token ?? fallback?.token
      return token ? token.trim() : text
    }
    if (typeof parsed === 'object' && parsed !== null) {
      const record = parsed as Record<string, unknown>
      let found: string | null = null
      if (typeof record.token === 'string') {
        found = record.token
      } else if (typeof record.access_token === 'string') {
        found = record.access_token
      }
      return found ? found.trim() : text
    }
  } catch {
    return text
  }
  return text
}

function stripWrappingQuotes(text: string): string {
  if (
    (text.startsWith('"') && text.endsWith('"')) ||
    (text.startsWith("'") && text.endsWith("'"))
  ) {
    return text.slice(1, -1).trim()
  }
  return text
}

function decodeJwtPayload(jwtToken: string): Record<string, unknown> | null {
  const parts = jwtToken.split('.')
  if (parts.length !== 3) return null

  try {
    let base64 = parts[1]!.replaceAll('-', '+').replaceAll('_', '/')
    while (base64.length % 4 !== 0) {
      base64 += '='
    }
    const decoded = atob(base64)
    const parsed: unknown = JSON.parse(decoded)
    return typeof parsed === 'object' && parsed !== null
      ? (parsed as Record<string, unknown>)
      : null
  } catch {
    return null
  }
}

export function parseMentariAuth(rawInput: string | null | undefined): ParsedMentariAuth {
  if (!rawInput || typeof rawInput !== 'string') {
    return { token: '', nim: '', fullName: '', role: '', exp: null, valid: false }
  }

  let text = rawInput.trim()
  if (text.startsWith('Bearer ')) {
    text = text.slice(7).trim()
  }

  text = stripWrappingQuotes(extractTokenFromStorageJson(text))
  const payload = decodeJwtPayload(text)
  if (!payload) {
    return { token: text, nim: '', fullName: '', role: '', exp: null, valid: false }
  }

  const nim = typeof payload.username === 'string' ? payload.username.trim() : ''
  const fullName = typeof payload.fullname === 'string' ? payload.fullname.trim() : ''
  const role = typeof payload.role === 'string' ? payload.role.trim() : ''
  const exp = typeof payload.exp === 'number' ? payload.exp : null
  const valid = Boolean(nim || fullName || payload.id)

  return { token: text, nim, fullName, role, exp, valid }
}

export function extractNimFromJwt(jwtToken: string | null | undefined): string {
  return parseMentariAuth(jwtToken).nim
}

export function getCourseSks(course: MentariCourseLike | null | undefined): number {
  if (!course) return 2
  if (typeof course.sks === 'number' && course.sks > 0) return course.sks
  if (typeof course.jml_sks === 'number' && course.jml_sks > 0) return course.jml_sks

  const name = course.coursename ?? course.nama_mata_kuliah ?? course.nama ?? ''
  const bracketMatch = /^\[(\d+)\]/.exec(name)
  if (bracketMatch) {
    const val = Number.parseInt(bracketMatch[1]!, 10)
    if (val > 0) return val
  }

  const code = (course.id_mata_kuliah ?? course.kode ?? course.kode_course ?? '').trim()
  const suffixMatch = /22[A-Z]{3}\d{3}(\d)/i.exec(code)
  if (suffixMatch) {
    const val = Number.parseInt(suffixMatch[1]!, 10)
    if (val > 0) return val
  }

  const upper = name.toUpperCase()
  if (upper.includes('JAVA') || upper.includes('DESIGN GRAFIS') || upper.includes('DESAIN GRAFIS')) {
    return 3
  }
  return 2
}

export function getMaxPertemuan(course: MentariCourseLike | null | undefined): number {
  return getCourseSks(course) >= 3 ? 21 : 14
}
