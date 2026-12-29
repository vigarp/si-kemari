export interface AgendaCopyEntry {
  weekLabel: string
  statusLabel: string
  meetingNo: number | null
  courseName: string
  title: string
  description: string | null
  deadlineLabel: string
  isCompleted: boolean
}

function formatSingleAgendaEntry(entry: AgendaCopyEntry): string {
  const weekAndStatus =
    entry.statusLabel && entry.statusLabel !== entry.weekLabel
      ? `${entry.weekLabel} · ${entry.statusLabel}`
      : entry.weekLabel
  const meetingPart = entry.meetingNo ? ` | Pertemuan ${entry.meetingNo}` : ''
  const completedPrefix = entry.isCompleted ? '[Selesai] ' : ''

  const lines = [
    `[${weekAndStatus}${meetingPart}] ${entry.courseName.trim()}`,
    `• ${completedPrefix}${entry.title.trim()}`,
  ]

  const desc = entry.description?.trim()
  if (desc) lines.push(`  ${desc}`)
  lines.push(`  Tenggat: ${entry.deadlineLabel.trim()}`)

  return lines.join('\n')
}

export function formatAgendasForClipboard(entries: AgendaCopyEntry[]): string {
  if (entries.length === 0) return ''
  return entries.map(formatSingleAgendaEntry).join('\n\n')
}
