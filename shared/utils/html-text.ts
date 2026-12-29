const HTML_ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
}

export function decodeHtmlEntities(text: string): string {
  return text.replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, (entity) => HTML_ENTITIES[entity] ?? entity)
}

function stripTagsLinear(input: string): string {
  let result = ''
  let insideTag = false
  for (const ch of input) {
    if (ch === '<') {
      insideTag = true
      continue
    }
    if (ch === '>') {
      insideTag = false
      continue
    }
    if (!insideTag) result += ch
  }
  return result
}

function normalizeWhitespaceLines(text: string): string {
  const lines = text.replaceAll('\r\n', '\n').split('\n')
  const out: string[] = []
  let emptyRun = 0

  for (const rawLine of lines) {
    const trimmedRight = rawLine.trimEnd()
    if (trimmedRight.length === 0) {
      emptyRun += 1
      if (emptyRun < 2) out.push('')
    } else {
      emptyRun = 0
      out.push(trimmedRight)
    }
  }
  return out.join('\n').trim()
}

export function stripHtmlToPlainText(html: string | null | undefined): string {
  if (!html) return ''

  const withBreaks = html
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/\s*(p|div|li|tr|h[1-6])\s*>/gi, '\n')
  const withoutTags = stripTagsLinear(withBreaks)

  return normalizeWhitespaceLines(decodeHtmlEntities(withoutTags))
}
