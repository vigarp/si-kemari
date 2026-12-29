export function formatTimeAgo(
  input: Date | string | number | null | undefined,
  now: Date = new Date(),
): string {
  if (input === null || input === undefined) return ''
  const date = input instanceof Date ? input : new Date(input)
  if (Number.isNaN(date.getTime())) return ''

  const diffSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)
  if (diffSeconds < 0) return 'baru saja'
  if (diffSeconds < 60) return 'baru saja'

  const diffMinutes = Math.floor(diffSeconds / 60)
  if (diffMinutes < 60) return `${diffMinutes} menit lalu`

  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours} jam lalu`

  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 30) return `${diffDays} hari lalu`

  const diffMonths = Math.floor(diffDays / 30)
  if (diffMonths < 12) return `${diffMonths} bulan lalu`

  const diffYears = Math.floor(diffMonths / 12)
  return `${diffYears} tahun lalu`
}
