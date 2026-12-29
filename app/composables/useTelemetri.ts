import type { ApiSuccess } from '#shared/types/api'
import {
  getMaxPertemuan,
  parseMentariAuth,
  type MentariCourseLike,
} from '#shared/utils/mentari-parser'
import {
  buildClassParticipationStats,
  buildDailyReplyActivity,
  buildPersonalReplyThreads,
} from '#shared/utils/telemetri-analytics'

const STORAGE_TOKEN_KEY = 'sikemari_mentari_jwt'
const STORAGE_NIM_KEY = 'sikemari_mentari_nim'
const STORAGE_NAME_KEY = 'sikemari_mentari_name'

export interface MentariCourse extends MentariCourseLike {
  kode_course: string
  coursename?: string
  nama_mata_kuliah?: string
}

export interface MentariSubSection {
  id?: string | number
  kode_template?: string
  warningAlert?: string | null
  judul?: string
  completion?: boolean
  is_completed?: boolean
  status?: string | null
  deskripsi?: string | null
}

export interface MentariSection {
  kode_section: string
  sub_section?: MentariSubSection[]
}

export interface MentariPeserta {
  nim: string
  nama_mahasiswa: string
  alamat_email?: string
}

export interface MentariCourseDetail {
  kode_course?: string
  data?: MentariSection[]
  peserta?: MentariPeserta[]
}

export interface MentariTopic {
  id: string | number
  judul?: string
  konten?: string
  deskripsi?: string
  createdAt?: string
  created_at?: string
}

export interface MentariReply {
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

const courseDetailCache = new Map<string, MentariCourseDetail>()
const forumScanCache = new Map<
  string,
  { detail: MentariCourseDetail; topics: MentariTopic[]; replies: MentariReply[]; status: string }
>()
let latestScanSeq = 0

function getScanKey(kodeCourse: string, meetingNo: number): string {
  return `${kodeCourse}::${meetingNo}`
}

function trimLeadingSlashes(value: string): string {
  let start = 0
  while (start < value.length && value[start] === '/') start += 1
  return value.slice(start)
}

function trimTrailingSlashes(value: string): string {
  let end = value.length
  while (end > 0 && value[end - 1] === '/') end -= 1
  return value.slice(0, end)
}

async function fetchViaGateway<T>(
  gatewayUrl: string,
  cleanPath: string,
  suffix: string,
  authToken: string,
): Promise<T | null> {
  try {
    const res = await fetch(`${gatewayUrl}/${cleanPath}${suffix}`, {
      headers: {
        Authorization: `Bearer ${authToken}`,
        Accept: 'application/json',
      },
    })
    if (res.status === 401) {
      throw new Error('Sesi token Mentari telah kedaluwarsa (401). Perbarui token Anda.')
    }
    if (res.ok) return (await res.json()) as T
  } catch (err) {
    if (err instanceof Error && err.message.includes('401')) throw err
  }
  return null
}

async function fetchViaProxy<T>(
  cleanPath: string,
  params: Record<string, string | number>,
  authToken: string,
): Promise<T> {
  const fallbackQs = new URLSearchParams({
    path: cleanPath,
    ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])),
  }).toString()
  const res = await fetch(`/api/mentari?${fallbackQs}`, {
    headers: {
      Authorization: `Bearer ${authToken}`,
      Accept: 'application/json',
    },
  })
  if (res.status === 401) {
    throw new Error('Sesi token Mentari telah kedaluwarsa (401). Perbarui token Anda.')
  }
  if (!res.ok) {
    const errJson = (await res.json().catch(() => ({}))) as { message?: string; statusMessage?: string }
    throw new Error(errJson.message ?? errJson.statusMessage ?? `Gagal memuat data (${res.status}).`)
  }
  return (await res.json()) as T
}

export function useTelemetri() {
  const config = useRuntimeConfig()
  const { isAuthenticated, fetchMe } = useAuth()

  const token = useState<string>('telemetri:token', () => '')
  const userNim = useState<string>('telemetri:nim', () => '')
  const userName = useState<string>('telemetri:name', () => '')
  const overrideNim = useState<string>('telemetri:overrideNim', () => '')
  const courses = useState<MentariCourse[]>('telemetri:courses', () => [])
  const selectedCourseKode = useState<string>('telemetri:courseKode', () => '')
  const selectedPertemuanNum = useState<number>('telemetri:pertemuan', () => 1)
  const courseDetail = useState<MentariCourseDetail | null>('telemetri:detail', () => null)
  const forumTopics = useState<MentariTopic[]>('telemetri:topics', () => [])
  const topicReplies = useState<MentariReply[]>('telemetri:replies', () => [])
  const loading = useState<boolean>('telemetri:loading', () => false)
  const scanning = useState<boolean>('telemetri:scanning', () => false)
  const scanningForum = useState<boolean>('telemetri:scanningForum', () => false)
  const error = useState<string | null>('telemetri:error', () => null)
  const statusMessage = useState<string>('telemetri:status', () => '')
  const isFromCache = useState<boolean>('telemetri:cached', () => false)

  const hasToken = computed(() => token.value.trim().length > 10)
  const activeNim = computed(() => overrideNim.value.trim() || userNim.value.trim())
  const selectedCourse = computed(
    () => courses.value.find((c) => c.kode_course === selectedCourseKode.value) ?? null,
  )
  const availableMeetingCount = computed(() => {
    let maxFromDetail = 0
    for (const sec of courseDetail.value?.data ?? []) {
      const m = /^PERTEMUAN_(\d+)$/.exec(sec.kode_section)
      if (m) {
        const n = Number.parseInt(m[1]!, 10)
        if (n > maxFromDetail) maxFromDetail = n
      }
    }
    return Math.max(maxFromDetail, getMaxPertemuan(selectedCourse.value))
  })

  const currentSection = computed(() => {
    const target = `PERTEMUAN_${selectedPertemuanNum.value}`
    return courseDetail.value?.data?.find((s) => s.kode_section === target) ?? null
  })

  const moduleStatuses = computed(() => {
    const subs = currentSection.value?.sub_section ?? []
    const find = (code: string) => subs.find((s) => s.kode_template === code) ?? null
    return {
      preTest: find('PRE_TEST'),
      forum: find('FORUM_DISKUSI'),
      postTest: find('POST_TEST'),
      kuesioner: find('KUESIONER') ?? find('QUESIONER'),
    }
  })

  const personalStats = computed(() =>
    buildPersonalReplyThreads(
      topicReplies.value,
      activeNim.value,
      courseDetail.value?.peserta ?? [],
    ),
  )

  const dailyActivity = computed(() =>
    buildDailyReplyActivity(topicReplies.value),
  )

  const classStats = computed(() =>
    buildClassParticipationStats(courseDetail.value?.peserta ?? [], topicReplies.value),
  )

  function setOverrideNim(nim: string): void {
    overrideNim.value = nim.trim()
  }

  function applyParsedToken(rawInput: string): boolean {
    const parsed = parseMentariAuth(rawInput)
    const clean = parsed.token || rawInput.trim()
    token.value = clean
    if (parsed.nim) userNim.value = parsed.nim
    if (parsed.fullName) userName.value = parsed.fullName

    if (import.meta.client) {
      if (clean) localStorage.setItem(STORAGE_TOKEN_KEY, clean)
      else localStorage.removeItem(STORAGE_TOKEN_KEY)
      if (parsed.nim) localStorage.setItem(STORAGE_NIM_KEY, parsed.nim)
      if (parsed.fullName) localStorage.setItem(STORAGE_NAME_KEY, parsed.fullName)
    }
    return parsed.valid
  }

  async function hydrateToken(): Promise<void> {
    if (!import.meta.client) return
    const saved = localStorage.getItem(STORAGE_TOKEN_KEY)
    if (saved) {
      applyParsedToken(saved)
      userNim.value = userNim.value || localStorage.getItem(STORAGE_NIM_KEY) || ''
      userName.value = userName.value || localStorage.getItem(STORAGE_NAME_KEY) || ''
      return
    }
    if (!isAuthenticated.value) return
    try {
      const res = await $fetch<ApiSuccess<{ token: string } | null>>('/api/auth/mentari-token')
      if (res.data?.token) {
        applyParsedToken(res.data.token)
      }
    } catch {
      // ignore if user has no saved token
    }
  }

  async function saveToken(
    rawInput: string,
    syncToAccount = false,
  ): Promise<{ ok: boolean; message?: string }> {
    const valid = applyParsedToken(rawInput)
    if (!valid) {
      return { ok: false, message: 'Token JWT Mentari tidak valid atau tidak dikenali.' }
    }
    if (syncToAccount && isAuthenticated.value) {
      try {
        await $fetch('/api/auth/mentari-token', {
          method: 'PUT',
          body: { rawInput },
        })
        await fetchMe(true)
      } catch {
        return { ok: true, message: 'Token aktif di perangkat, namun gagal sinkron ke akun.' }
      }
    }
    return { ok: true }
  }

  function clearLocalToken(): void {
    token.value = ''
    userNim.value = ''
    userName.value = ''
    overrideNim.value = ''
    courses.value = []
    selectedCourseKode.value = ''
    courseDetail.value = null
    forumTopics.value = []
    topicReplies.value = []
    courseDetailCache.clear()
    forumScanCache.clear()
    isFromCache.value = false
    if (import.meta.client) {
      localStorage.removeItem(STORAGE_TOKEN_KEY)
      localStorage.removeItem(STORAGE_NIM_KEY)
      localStorage.removeItem(STORAGE_NAME_KEY)
    }
  }

  async function apiFetch<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
    if (!hasToken.value) {
      throw new Error('Token Mentari belum diatur.')
    }
    const cleanPath = trimLeadingSlashes(path)
    const qs = new URLSearchParams(
      Object.entries(params).map(([k, v]) => [k, String(v)]),
    ).toString()
    const suffix = qs ? `?${qs}` : ''
    const gatewayUrl = trimTrailingSlashes(config.public.mentariGatewayUrl)
    const authToken = token.value.trim()

    if (import.meta.client && gatewayUrl) {
      const data = await fetchViaGateway<T>(gatewayUrl, cleanPath, suffix, authToken)
      if (data !== null) return data
    }

    return fetchViaProxy<T>(cleanPath, params, authToken)
  }

  async function loadCourses(): Promise<void> {
    if (!hasToken.value) return
    loading.value = true
    error.value = null
    try {
      const res = await apiFetch<{ data?: MentariCourse[] }>('user-course', { page: 1, limit: 100 })
      courses.value = res.data ?? []
      if (!selectedCourseKode.value && courses.value.length > 0) {
        selectedCourseKode.value = courses.value[0]!.kode_course
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Gagal memuat daftar mata kuliah.'
    } finally {
      loading.value = false
    }
  }

  async function loadCourseDetail(forceRefresh = false): Promise<void> {
    const targetCourse = selectedCourseKode.value
    if (!hasToken.value || !targetCourse) return
    error.value = null

    if (forceRefresh) {
      courseDetailCache.delete(targetCourse)
      forumScanCache.delete(getScanKey(targetCourse, selectedPertemuanNum.value))
    }

    const cached = courseDetailCache.get(targetCourse)
    if (cached) {
      courseDetail.value = cached
      isFromCache.value = true
      return
    }

    scanning.value = true
    isFromCache.value = false
    statusMessage.value = 'Mengambil modul perkuliahan...'
    forumTopics.value = []
    topicReplies.value = []

    try {
      const detail = await apiFetch<MentariCourseDetail>(`user-course/${targetCourse}`)
      courseDetailCache.set(targetCourse, detail)
      courseDetail.value = detail
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Gagal mengambil detail mata kuliah.'
    } finally {
      scanning.value = false
    }
  }

  async function fetchForumTopicsAndReplies(
    forumId: string | number,
  ): Promise<{ topics: MentariTopic[]; replies: MentariReply[] }> {
    const topicsRes = await apiFetch<{ topics?: MentariTopic[]; data?: MentariTopic[] }>(
      `forum/topic/${forumId}`,
    )
    const topics = topicsRes.topics ?? topicsRes.data ?? []
    const replies: MentariReply[] = []

    for (const topic of topics) {
      const replyRes = await apiFetch<{ data?: MentariReply[] }>(`forum/reply/${topic.id}`)
      for (const r of replyRes.data ?? []) {
        replies.push({
          ...r,
          _topicId: topic.id,
          _topicJudul: topic.judul ?? 'Diskusi',
        })
      }
    }

    return { topics, replies }
  }

  function applyCachedForumScan(cacheKey: string): boolean {
    const cached = forumScanCache.get(cacheKey)
    if (!cached) return false
    courseDetail.value = cached.detail
    forumTopics.value = cached.topics
    topicReplies.value = cached.replies
    statusMessage.value = cached.status
    isFromCache.value = true
    return true
  }

  function saveForumScanResult(
    cacheKey: string,
    topics: MentariTopic[],
    replies: MentariReply[],
  ): void {
    forumTopics.value = topics
    topicReplies.value = replies
    statusMessage.value = `Ditemukan ${topics.length} topik dan ${replies.length} balasan.`
    if (courseDetail.value) {
      forumScanCache.set(cacheKey, {
        detail: courseDetail.value,
        topics,
        replies,
        status: statusMessage.value,
      })
    }
  }

  async function executeForumScan(
    targetCourse: string,
    cacheKey: string,
    scanSeq: number,
    forceRefresh: boolean,
  ): Promise<void> {
    if (courseDetail.value?.kode_course !== targetCourse || forceRefresh) {
      await loadCourseDetail(forceRefresh)
      if (error.value || scanSeq !== latestScanSeq) return
    }

    const forum = moduleStatuses.value.forum
    if (!forum?.id || forum.warningAlert) {
      if (scanSeq !== latestScanSeq) return
      forumTopics.value = []
      topicReplies.value = []
      statusMessage.value = forum?.warningAlert ?? 'Forum diskusi belum dibuka oleh dosen.'
      return
    }

    const { topics, replies } = await fetchForumTopicsAndReplies(forum.id)
    if (scanSeq !== latestScanSeq) return
    saveForumScanResult(cacheKey, topics, replies)
  }

  async function scanForumDetails(forceRefresh = false): Promise<void> {
    const targetCourse = selectedCourseKode.value
    const meetingNo = selectedPertemuanNum.value
    if (!hasToken.value || !targetCourse) return
    error.value = null

    const cacheKey = getScanKey(targetCourse, meetingNo)
    if (!forceRefresh && applyCachedForumScan(cacheKey)) return

    const scanSeq = ++latestScanSeq
    scanningForum.value = true
    isFromCache.value = false
    statusMessage.value = 'Memeriksa topik forum...'
    try {
      await executeForumScan(targetCourse, cacheKey, scanSeq, forceRefresh)
    } catch (err) {
      if (scanSeq === latestScanSeq) {
        error.value = err instanceof Error ? err.message : 'Gagal memindai forum diskusi.'
      }
    } finally {
      if (scanSeq === latestScanSeq) {
        scanningForum.value = false
      }
    }
  }

  return {
    token,
    userNim,
    userName,
    overrideNim,
    activeNim,
    hasToken,
    courses,
    selectedCourse,
    selectedCourseKode,
    selectedPertemuanNum,
    availableMeetingCount,
    courseDetail,
    moduleStatuses,
    forumTopics,
    topicReplies,
    personalStats,
    dailyActivity,
    classStats,
    loading,
    scanning,
    scanningForum,
    error,
    statusMessage,
    isFromCache,
    setOverrideNim,
    hydrateToken,
    saveToken,
    clearLocalToken,
    loadCourses,
    loadCourseDetail,
    scanForumDetails,
  }
}
