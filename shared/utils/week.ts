import type { WeekStatus } from '../types/domain'

export const PEKAN_TO_NUMBER_MAP: Record<string, number | 'UTS' | 'UAS'> = {
  I: 1,
  II: 2,
  III: 3,
  IV: 4,
  V: 5,
  VI: 6,
  VII: 7,
  UTS: 'UTS',
  VIII: 8,
  IX: 9,
  X: 10,
  XI: 11,
  XII: 12,
  XIII: 13,
  XIV: 14,
  UAS: 'UAS',
}

const MONTH_MAP: Record<string, number> = {
  januari: 0,
  februari: 1,
  maret: 2,
  april: 3,
  mei: 4,
  juni: 5,
  juli: 6,
  agustus: 7,
  september: 8,
  oktober: 9,
  november: 10,
  desember: 11,
}

export interface DateRange {
  start: Date
  end: Date
}

export interface WeekScheduleLike {
  weekCode: string
  daringStartDate?: string | null
  daringEndDate?: string | null
}

export interface ActiveWeekInfo {
  detectedIndex: number
  status: Exclude<WeekStatus, 'past'>
}

export function getPekanNumber(pekan: string | number | null | undefined): number | 'UTS' | 'UAS' {
  if (pekan === null || pekan === undefined) return 1
  if (typeof pekan === 'number') return pekan

  const trimmed = pekan.trim()
  const upper = trimmed.toUpperCase()
  if (upper === 'UTS' || upper === 'PEKAN UTS') return 'UTS'
  if (upper === 'UAS' || upper === 'PEKAN UAS') return 'UAS'

  const mapped = PEKAN_TO_NUMBER_MAP[upper]
  if (mapped !== undefined) return mapped

  const parsed = Number.parseInt(upper.replace(/^PEKAN\s*/i, ''), 10)
  return Number.isNaN(parsed) ? 1 : parsed
}

export function getPekanSortOrder(pekan: string | number | null | undefined): number {
  const num = getPekanNumber(pekan)
  if (num === 'UTS') return 7.5
  if (num === 'UAS') return 14.5
  return num
}

export function getPekanLabel(pekan: string | number | null | undefined): string {
  const num = getPekanNumber(pekan)
  if (num === 'UTS') return 'Pekan UTS'
  if (num === 'UAS') return 'Pekan UAS'
  return `Pekan ${num}`
}

export function getAgendaWeekStatus(
  weekCode: string | number,
  activeWeek: string | number,
  activeStatus: Exclude<WeekStatus, 'past'>,
): WeekStatus {
  const targetOrder = getPekanSortOrder(weekCode)
  const activeOrder = getPekanSortOrder(activeWeek)
  if (targetOrder < activeOrder) return 'past'
  if (targetOrder > activeOrder) return 'upcoming'
  return activeStatus
}

function parseIsoDay(iso: string, endOfDay: boolean): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim())
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2]) - 1
  const day = Number(match[3])
  return endOfDay
    ? new Date(year, month, day, 23, 59, 59, 999)
    : new Date(year, month, day, 0, 0, 0, 0)
}

export function parsePekanDateRange(dateStr: string | null | undefined): DateRange | null {
  if (!dateStr) return null
  const clean = dateStr.trim()

  const twoMonth = /^(\d+)\s+([a-zA-Z]+)\s+[–-]\s+(\d+)\s+([a-zA-Z]+)\s+(\d{4})$/.exec(clean)
  if (twoMonth) {
    const m1 = MONTH_MAP[twoMonth[2]!.toLowerCase()]
    const m2 = MONTH_MAP[twoMonth[4]!.toLowerCase()]
    const year = Number(twoMonth[5])
    if (m1 === undefined || m2 === undefined) return null
    return {
      start: new Date(year, m1, Number(twoMonth[1]), 0, 0, 0, 0),
      end: new Date(year, m2, Number(twoMonth[3]), 23, 59, 59, 999),
    }
  }

  const oneMonth = /^(\d+)\s*[–-]\s*(\d+)\s+([a-zA-Z]+)\s+(\d{4})$/.exec(clean)
  if (oneMonth) {
    const month = MONTH_MAP[oneMonth[3]!.toLowerCase()]
    const year = Number(oneMonth[4])
    if (month === undefined) return null
    return {
      start: new Date(year, month, Number(oneMonth[1]), 0, 0, 0, 0),
      end: new Date(year, month, Number(oneMonth[2]), 23, 59, 59, 999),
    }
  }

  return null
}

function getWeekRange(week: WeekScheduleLike): DateRange | null {
  if (!week.daringStartDate || !week.daringEndDate) return null
  const start = parseIsoDay(week.daringStartDate, false)
  const end = parseIsoDay(week.daringEndDate, true)
  if (!start || !end) return null
  return { start, end }
}

export function computeActiveWeekInfo(
  weeks: WeekScheduleLike[],
  now: Date = new Date(),
): ActiveWeekInfo {
  if (weeks.length === 0) return { detectedIndex: 0, status: 'upcoming' }

  const ranges = weeks.map(getWeekRange)

  const ongoingIndex = ranges.findIndex((r) => r && now >= r.start && now <= r.end)
  if (ongoingIndex !== -1) return { detectedIndex: ongoingIndex, status: 'ongoing' }

  for (let i = 0; i < ranges.length - 1; i++) {
    const current = ranges[i]
    const next = ranges[i + 1]
    if (current && next && now > current.end && now < next.start) {
      return { detectedIndex: i + 1, status: 'upcoming' }
    }
  }

  const first = ranges.find((r): r is DateRange => r !== null)
  const last = [...ranges].reverse().find((r): r is DateRange => r !== null)
  if (first && now < first.start) return { detectedIndex: 0, status: 'upcoming' }
  if (last && now > last.end) return { detectedIndex: weeks.length - 1, status: 'ongoing' }

  return { detectedIndex: 0, status: 'ongoing' }
}

export function buildLmsUrl(
  semesterCode: string,
  classCode: string,
  courseCode: string | null | undefined,
  meetingNo?: number | null,
): string {
  if (!courseCode) return 'https://mentari.unpam.ac.id/u-courses'
  const accordParam = meetingNo ? `?accord_pertemuan=PERTEMUAN_${meetingNo}` : ''
  return `https://mentari.unpam.ac.id/u-courses/${semesterCode}-${classCode}-${courseCode}${accordParam}`
}

export function buildPresensiUrl(
  semesterCode: string,
  classCode: string,
  courseCode: string | null | undefined,
): string {
  if (!courseCode) return 'https://my.unpam.ac.id/presensi'
  return `https://my.unpam.ac.id/presensi/pertemuan/${courseCode}/${classCode}/${semesterCode}`
}
