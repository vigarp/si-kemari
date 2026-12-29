import type { ApiSuccess } from '#shared/types/api'
import type { AttendanceSession, AttendanceStatus, Course } from '#shared/types/domain'

export interface AttendanceStudent {
  id: string
  nim: string
  fullName: string
  phone: string | null
  memberRole: 'pengurus' | 'student'
  isGuest: boolean
  guestCourseIds: string[]
}

interface AttendancePayload {
  courses: Course[]
  students: AttendanceStudent[]
  sessions: AttendanceSession[]
}

function getStorageKey(classId: string, suffix: string): string {
  return `sikemari_mhadir_${classId}_${suffix}`
}

function readJson<T>(key: string, fallback: T): T {
  if (!import.meta.client) return fallback
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeJson<T>(key: string, value: T): void {
  if (!import.meta.client) return
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // ignore quota errors
  }
}

export function useAttendance() {
  const { selectedClassId } = useAcademicContext()
  const { isAuthenticated } = useAuth()

  const courses = useState<Course[]>('mhadir:courses', () => [])
  const students = useState<AttendanceStudent[]>('mhadir:students', () => [])
  const sessions = useState<AttendanceSession[]>('mhadir:sessions', () => [])
  const pendingIds = useState<string[]>('mhadir:pending', () => [])
  const isOnline = useState<boolean>('mhadir:online', () => true)
  const isSyncing = useState<boolean>('mhadir:syncing', () => false)
  const syncError = useState<string>('mhadir:syncError', () => '')
  const lastSyncedAt = useState<string | null>('mhadir:lastSync', () => null)

  const pendingCount = computed(() => pendingIds.value.length)

  function loadLocal(): void {
    const classId = selectedClassId.value
    if (!classId) return
    courses.value = readJson(getStorageKey(classId, 'courses'), [])
    students.value = readJson(getStorageKey(classId, 'students'), [])
    sessions.value = readJson(getStorageKey(classId, 'sessions'), [])
    pendingIds.value = readJson(getStorageKey(classId, 'pending'), [])
  }

  function persistSessions(): void {
    const classId = selectedClassId.value
    if (!classId) return
    writeJson(getStorageKey(classId, 'sessions'), sessions.value)
  }

  function markPending(sessionId: string): void {
    if (!pendingIds.value.includes(sessionId)) {
      pendingIds.value = [...pendingIds.value, sessionId]
      if (selectedClassId.value) {
        writeJson(getStorageKey(selectedClassId.value, 'pending'), pendingIds.value)
      }
    }
  }

  async function fetchRemoteData(): Promise<void> {
    const classId = selectedClassId.value
    if (!classId) return
    loadLocal()
    try {
      const res = await $fetch<ApiSuccess<AttendancePayload>>('/api/presensi', {
        query: { classId },
      })
      courses.value = res.data.courses
      students.value = res.data.students
      writeJson(getStorageKey(classId, 'courses'), courses.value)
      writeJson(getStorageKey(classId, 'students'), students.value)

      const merged = [...sessions.value]
      const pendingSet = new Set(pendingIds.value)
      for (const remote of res.data.sessions) {
        const idx = merged.findIndex((s) => s.id === remote.id)
        if (idx === -1) {
          merged.push(remote)
        } else if (!pendingSet.has(remote.id) && remote.updatedAt >= (merged[idx]?.updatedAt ?? 0)) {
          merged[idx] = remote
        }
      }
      sessions.value = merged
      persistSessions()
      lastSyncedAt.value = new Date().toISOString()
    } catch {
      // stay with local cache when offline
    }
  }

  async function syncPendingSessions(): Promise<void> {
    const classId = selectedClassId.value
    if (!classId || !isAuthenticated.value || pendingIds.value.length === 0) return
    if (import.meta.client && !navigator.onLine) {
      isOnline.value = false
      return
    }

    isSyncing.value = true
    syncError.value = ''
    try {
      const pendingSet = new Set(pendingIds.value)
      const toSync = sessions.value.filter((s) => pendingSet.has(s.id))
      if (toSync.length === 0) {
        pendingIds.value = []
        writeJson(getStorageKey(classId, 'pending'), [])
        return
      }

      const res = await $fetch<ApiSuccess<{ sessions: AttendanceSession[] }>>('/api/presensi/sync', {
        method: 'POST',
        body: { classId, sessions: toSync },
      })
      pendingIds.value = []
      writeJson(getStorageKey(classId, 'pending'), [])
      sessions.value = res.data.sessions
      persistSessions()
      lastSyncedAt.value = new Date().toISOString()
    } catch (err) {
      syncError.value = err instanceof Error ? err.message : 'Gagal sinkronisasi presensi.'
    } finally {
      isSyncing.value = false
    }
  }

  function getOrCreateSession(
    courseId: string,
    date: string,
    meetingNo?: number | null,
  ): AttendanceSession | null {
    const classId = selectedClassId.value
    if (!classId) return null
    const id = `${classId}_${courseId}_${date}`
    let found = sessions.value.find((s) => s.id === id) ?? null
    if (!found) {
      found = {
        id,
        classId,
        courseId,
        date,
        meetingNo: meetingNo ?? null,
        note: null,
        updatedAt: Date.now(),
        records: {},
      }
      sessions.value = [found, ...sessions.value]
      persistSessions()
      markPending(id)
    }
    return found
  }

  function updateSessionRecord(
    sessionId: string,
    studentId: string,
    status: AttendanceStatus,
  ): void {
    const idx = sessions.value.findIndex((s) => s.id === sessionId)
    if (idx === -1) return
    const current = sessions.value[idx]!
    sessions.value[idx] = {
      ...current,
      records: { ...current.records, [studentId]: status },
      updatedAt: Date.now(),
    }
    persistSessions()
    markPending(sessionId)
    if (isOnline.value) {
      void syncPendingSessions()
    }
  }

  function markAllPresent(sessionId: string, studentIds: string[]): void {
    const idx = sessions.value.findIndex((s) => s.id === sessionId)
    if (idx === -1) return
    const current = sessions.value[idx]!
    const nextRecords: Record<string, AttendanceStatus> = { ...current.records }
    for (const id of studentIds) {
      nextRecords[id] = 'present'
    }
    sessions.value[idx] = {
      ...current,
      records: nextRecords,
      updatedAt: Date.now(),
    }
    persistSessions()
    markPending(sessionId)
    if (isOnline.value) {
      void syncPendingSessions()
    }
  }

  function getStudentsForCourse(courseId: string): AttendanceStudent[] {
    return students.value.filter(
      (st) => !st.isGuest || st.guestCourseIds.length === 0 || st.guestCourseIds.includes(courseId),
    )
  }

  function attachConnectivityListeners(): () => void {
    if (!import.meta.client) return () => {}
    isOnline.value = navigator.onLine
    const handleOnline = () => {
      isOnline.value = true
      void syncPendingSessions()
    }
    const handleOffline = () => {
      isOnline.value = false
    }
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }

  return {
    courses,
    students,
    sessions,
    isOnline,
    isSyncing,
    syncError,
    lastSyncedAt,
    pendingCount,
    fetchRemoteData,
    syncPendingSessions,
    getOrCreateSession,
    updateSessionRecord,
    markAllPresent,
    getStudentsForCourse,
    attachConnectivityListeners,
  }
}
