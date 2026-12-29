export interface MentariReplyLike {
  id: string | number
  id_parent?: string | number | null
  id_dosen?: string | number | null
  nim?: string | null
  konten?: string
  createdAt?: string
  created_at?: string
  dosen?: { nama_gelar?: string; nama_dosen?: string } | null
  mahasiswa?: { nama_mahasiswa?: string } | null
  nama_mahasiswa?: string
  _topicId?: string | number
  _topicJudul?: string
}

export interface MentariPesertaLike {
  nim: string
  nama_mahasiswa: string
}

export interface PersonalReplyChild {
  id: string | number
  isDosen: boolean
  isSelf: boolean
  author: string
  konten: string
  createdAt: string | null
}

export interface PersonalReplyThread {
  id: string | number
  index: number
  topicJudul: string
  konten: string
  createdAt: string | null
  children: PersonalReplyChild[]
}

export interface LecturerReplySummary {
  id: string | number
  author: string
  konten: string
  createdAt: string | null
}

export interface PersonalReplyStats {
  nim: string
  myReplyCount: number
  isEligible: boolean
  topicBreakdown: Record<string, number>
  threads: PersonalReplyThread[]
  lecturerReplies: LecturerReplySummary[]
}

export interface DailyActivityDay {
  dateKey: string
  dayLabel: string
  dayNumber: string
  studentCount: number
  lecturerCount: number
  total: number
  studentHeightPct: number
  lecturerHeightPct: number
}

export interface DailyReplyActivity {
  totalReplies: number
  totalStudentReplies: number
  totalLecturerReplies: number
  days: DailyActivityDay[]
}

export interface ClassStudentParticipation {
  index: number
  nim: string
  nama: string
  topicBreakdown: Record<string, number>
  totalReplies: number
  status: 'eligible' | 'partial' | 'none'
}

export interface ClassParticipationStats {
  totalStudents: number
  eligibleCount: number
  partialCount: number
  noneCount: number
  needsReminderCount: number
  percentage: string
  students: ClassStudentParticipation[]
}

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const

const SHORT_DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const

function isLecturerReply(reply: MentariReplyLike): boolean {
  return reply.id_dosen != null || Boolean(reply.dosen)
}

function getReplyTimestamp(reply: MentariReplyLike): string | null {
  return reply.createdAt ?? reply.created_at ?? null
}

function getLecturerName(reply: MentariReplyLike): string {
  return reply.dosen?.nama_gelar ?? reply.dosen?.nama_dosen ?? 'Dosen Pengampu'
}

function getStudentName(
  reply: MentariReplyLike,
  studentNameByNim: Map<string, string>,
): string {
  const fromReply = reply.mahasiswa?.nama_mahasiswa ?? reply.nama_mahasiswa
  if (fromReply) return fromReply
  const nimKey = (reply.nim ?? '').trim()
  if (nimKey && studentNameByNim.has(nimKey)) {
    return studentNameByNim.get(nimKey)!
  }
  return nimKey || 'Mahasiswa'
}

export function formatMentariTimestamp(iso: string | null | undefined): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''

  const day = date.getDate()
  const month = SHORT_MONTHS[date.getMonth()] ?? ''
  const year = date.getFullYear()
  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  return `${day} ${month} ${year}, ${hh}.${mm}`
}

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function buildPersonalReplyThreads(
  replies: MentariReplyLike[],
  nimTarget: string,
  peserta: MentariPesertaLike[] = [],
): PersonalReplyStats {
  const studentNameByNim = new Map<string, string>()
  for (const p of peserta) {
    const key = p.nim.trim()
    if (key && p.nama_mahasiswa) studentNameByNim.set(key, p.nama_mahasiswa)
  }

  const cleanNim = nimTarget.trim()
  const myReplies = cleanNim
    ? replies.filter((r) => (r.nim ?? '').trim() === cleanNim)
    : []
  const myReplyIds = new Set(myReplies.map((r) => String(r.id)))

  const topicBreakdown: Record<string, number> = {}
  for (const r of myReplies) {
    const title = r._topicJudul ?? 'Diskusi'
    topicBreakdown[title] = (topicBreakdown[title] ?? 0) + 1
  }

  const childrenByParent = new Map<string, MentariReplyLike[]>()
  for (const r of replies) {
    if (r.id_parent == null) continue
    const parentKey = String(r.id_parent)
    if (!myReplyIds.has(parentKey)) continue
    const bucket = childrenByParent.get(parentKey) ?? []
    bucket.push(r)
    childrenByParent.set(parentKey, bucket)
  }

  const threads: PersonalReplyThread[] = myReplies.map((r, idx) => {
    const children = (childrenByParent.get(String(r.id)) ?? []).map((child) => {
      const lecturer = isLecturerReply(child)
      const self = !lecturer && Boolean(cleanNim) && (child.nim ?? '').trim() === cleanNim
      return {
        id: child.id,
        isDosen: lecturer,
        isSelf: self,
        author: lecturer ? getLecturerName(child) : getStudentName(child, studentNameByNim),
        konten: child.konten ?? '',
        createdAt: getReplyTimestamp(child),
      }
    })

    return {
      id: r.id,
      index: idx + 1,
      topicJudul: r._topicJudul ?? 'Diskusi',
      konten: r.konten ?? '',
      createdAt: getReplyTimestamp(r),
      children,
    }
  })

  const lecturerReplies: LecturerReplySummary[] = replies
    .filter((r) => r.id_parent != null && myReplyIds.has(String(r.id_parent)) && isLecturerReply(r))
    .map((r) => ({
      id: r.id,
      author: getLecturerName(r),
      konten: r.konten ?? '',
      createdAt: getReplyTimestamp(r),
    }))

  return {
    nim: cleanNim,
    myReplyCount: myReplies.length,
    isEligible: myReplies.length >= 2,
    topicBreakdown,
    threads,
    lecturerReplies,
  }
}

export function buildDailyReplyActivity(replies: MentariReplyLike[]): DailyReplyActivity {
  const buckets = new Map<
    string,
    { date: Date; studentCount: number; lecturerCount: number }
  >()
  let totalStudentReplies = 0
  let totalLecturerReplies = 0

  for (const r of replies) {
    const ts = getReplyTimestamp(r)
    if (!ts) continue
    const date = new Date(ts)
    if (Number.isNaN(date.getTime())) continue

    const key = toLocalDateKey(date)
    const entry = buckets.get(key) ?? {
      date: new Date(date.getFullYear(), date.getMonth(), date.getDate()),
      studentCount: 0,
      lecturerCount: 0,
    }
    if (isLecturerReply(r)) {
      entry.lecturerCount += 1
      totalLecturerReplies += 1
    } else {
      entry.studentCount += 1
      totalStudentReplies += 1
    }
    buckets.set(key, entry)
  }

  const ordered = Array.from(buckets.entries()).sort(([a], [b]) => a.localeCompare(b))
  const maxTotal = ordered.reduce(
    (max, [, item]) => Math.max(max, item.studentCount + item.lecturerCount),
    0,
  )

  const days: DailyActivityDay[] = ordered.map(([dateKey, item]) => {
    const total = item.studentCount + item.lecturerCount
    const scale = maxTotal > 0 ? maxTotal : 1
    return {
      dateKey,
      dayLabel: SHORT_DAYS[item.date.getDay()] ?? '',
      dayNumber: String(item.date.getDate()),
      studentCount: item.studentCount,
      lecturerCount: item.lecturerCount,
      total,
      studentHeightPct: Math.round((item.studentCount / scale) * 100),
      lecturerHeightPct: Math.round((item.lecturerCount / scale) * 100),
    }
  })

  return {
    totalReplies: totalStudentReplies + totalLecturerReplies,
    totalStudentReplies,
    totalLecturerReplies,
    days,
  }
}

export function buildClassParticipationStats(
  peserta: MentariPesertaLike[],
  replies: MentariReplyLike[],
): ClassParticipationStats {
  const replyTotals = new Map<string, number>()
  const topicMapByNim = new Map<string, Record<string, number>>()

  for (const r of replies) {
    if (!r.nim || isLecturerReply(r)) continue
    const key = r.nim.trim()
    if (!key) continue

    replyTotals.set(key, (replyTotals.get(key) ?? 0) + 1)
    const breakdown = topicMapByNim.get(key) ?? {}
    const topicTitle = r._topicJudul ?? 'Diskusi'
    breakdown[topicTitle] = (breakdown[topicTitle] ?? 0) + 1
    topicMapByNim.set(key, breakdown)
  }

  let eligibleCount = 0
  let partialCount = 0
  let noneCount = 0

  const students: ClassStudentParticipation[] = peserta.map((p, idx) => {
    const key = p.nim.trim()
    const total = replyTotals.get(key) ?? 0
    let status: 'eligible' | 'partial' | 'none' = 'none'

    if (total >= 2) {
      status = 'eligible'
      eligibleCount += 1
    } else if (total === 1) {
      status = 'partial'
      partialCount += 1
    } else {
      noneCount += 1
    }

    return {
      index: idx + 1,
      nim: p.nim,
      nama: p.nama_mahasiswa,
      topicBreakdown: topicMapByNim.get(key) ?? {},
      totalReplies: total,
      status,
    }
  })

  const totalStudents = students.length
  const percentage =
    totalStudents > 0 ? ((eligibleCount / totalStudents) * 100).toFixed(1) : '0.0'

  return {
    totalStudents,
    eligibleCount,
    partialCount,
    noneCount,
    needsReminderCount: partialCount + noneCount,
    percentage,
    students,
  }
}
