export function normalizeWhatsAppNumber(raw: string | null | undefined): string | null {
  if (!raw) return null
  const digits = raw.replace(/\D/g, '')
  if (digits.length < 9 || digits.length > 15) return null

  if (digits.startsWith('62')) {
    return digits.startsWith('628') ? digits : null
  }
  if (digits.startsWith('08')) {
    return `62${digits.slice(1)}`
  }
  if (digits.startsWith('8')) {
    return `62${digits}`
  }
  return null
}

export function getWhatsAppLink(
  rawPhone: string | null | undefined,
  message?: string,
): string | null {
  const normalized = normalizeWhatsAppNumber(rawPhone)
  if (!normalized) return null
  if (!message) return `https://wa.me/${normalized}`
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`
}
