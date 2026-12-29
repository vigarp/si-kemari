import { normalizeWhatsAppNumber } from './phone'

export interface ParsedStudentRow {
  nim: string
  fullName: string
  phone?: string
}

function splitLineToParts(line: string): string[] {
  if (line.includes('\t')) return line.split('\t')
  if (line.includes(';')) return line.split(';')
  if (line.includes(',')) return line.split(',')

  const spaceIdx = line.search(/\s/)
  if (spaceIdx > 0) {
    const first = line.slice(0, spaceIdx).trim()
    const rest = line.slice(spaceIdx).trim()
    if (first && rest) return [first, rest]
  }
  return []
}

function stripQuotes(value: string): string {
  const trimmed = value.trim()
  let start = 0
  let end = trimmed.length
  const isQuote = (ch: string | undefined) => ch === '\'' || ch === '"' || ch === '`'
  while (start < end && isQuote(trimmed[start])) start += 1
  while (end > start && isQuote(trimmed[end - 1])) end -= 1
  return trimmed.slice(start, end).trim()
}

function isHeaderRow(nim: string, name: string): boolean {
  const n = nim.toLowerCase()
  const nm = name.toLowerCase()
  return (
    n.includes('nim') ||
    nm.includes('nama') ||
    n === 'no' ||
    n === 'id' ||
    n === 'nomor' ||
    nm.includes('wa') ||
    nm.includes('whatsapp') ||
    nm.includes('telepon')
  )
}

function normalizeNimAndName(rawFirst: string, rawSecond: string): { nim: string; fullName: string } {
  const first = stripQuotes(rawFirst)
  const second = stripQuotes(rawSecond)
  if (/^\d{6,}$/.test(second) && !/^\d{6,}$/.test(first)) {
    return { nim: second, fullName: first }
  }
  return { nim: first, fullName: second }
}

function isLikelyPhoneString(raw: string, normalized: string | null): boolean {
  return (
    Boolean(normalized) &&
    (raw.includes('+') || raw.startsWith('08') || raw.startsWith('628') || raw.startsWith('8'))
  )
}

function extractPhoneAndParts(parts: string[]): { phone: string | null; nonPhoneParts: string[] } {
  let phone: string | null = null
  const nonPhoneParts: string[] = []

  for (const part of parts) {
    const clean = stripQuotes(part)
    if (!clean) continue
    const normalized = normalizeWhatsAppNumber(clean)
    if (!phone && clean.length <= 16 && isLikelyPhoneString(clean, normalized)) {
      phone = normalized
    } else {
      nonPhoneParts.push(clean)
    }
  }

  if (nonPhoneParts.length >= 3 && /^\d{1,3}$/.test(nonPhoneParts[0]!)) {
    nonPhoneParts.shift()
  }

  return { phone, nonPhoneParts }
}

function parseSingleLine(line: string): ParsedStudentRow | null {
  const trimmed = line.trim()
  if (!trimmed) return null

  const parts = splitLineToParts(trimmed)
  if (parts.length < 2) return null

  const { phone, nonPhoneParts } = extractPhoneAndParts(parts)
  if (nonPhoneParts.length < 2) return null

  const { nim, fullName } = normalizeNimAndName(
    nonPhoneParts[0]!,
    nonPhoneParts.slice(1).join(' '),
  )
  if (isHeaderRow(nim, fullName) || !nim || !fullName) return null

  return phone ? { nim, fullName, phone } : { nim, fullName }
}

export function parseExcelStudentText(rawText: string | null | undefined): ParsedStudentRow[] {
  const text = (rawText ?? '').trim()
  if (!text) return []

  const results: ParsedStudentRow[] = []
  for (const line of text.split(/\r?\n/)) {
    const row = parseSingleLine(line)
    if (row) results.push(row)
  }
  return results
}
