export type LastVisitedActionType = 'mentari' | 'presensi'

export interface LastVisitedRecord {
  courseId: string
  type: LastVisitedActionType
  weekCode: string
  timestamp: number
}

const STORAGE_KEY = 'sikemari_last_visited'

function readStored(): LastVisitedRecord | null {
  if (!import.meta.client) return null
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<LastVisitedRecord>
    if (
      typeof parsed.courseId === 'string' &&
      (parsed.type === 'mentari' || parsed.type === 'presensi') &&
      typeof parsed.weekCode === 'string' &&
      typeof parsed.timestamp === 'number'
    ) {
      return parsed as LastVisitedRecord
    }
    return null
  } catch {
    return null
  }
}

export function useLastVisited() {
  const lastVisited = useState<LastVisitedRecord | null>('portal:lastVisited', () => null)

  function hydrate(): void {
    if (!import.meta.client) return
    lastVisited.value = readStored()
  }

  function markVisited(courseId: string, type: LastVisitedActionType, weekCode: string): void {
    const record: LastVisitedRecord = {
      courseId,
      type,
      weekCode,
      timestamp: Date.now(),
    }
    lastVisited.value = record
    if (!import.meta.client) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(record))
    } catch {
      // ignore storage errors
    }
  }

  function clearVisited(): void {
    lastVisited.value = null
    if (!import.meta.client) return
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore storage errors
    }
  }

  function isButtonLastVisited(
    courseId: string,
    type: LastVisitedActionType,
    weekCode: string,
  ): boolean {
    const cur = lastVisited.value
    return cur?.courseId === courseId && cur.type === type && cur.weekCode === weekCode
  }

  function isCourseLastVisited(courseId: string, weekCode: string): boolean {
    const cur = lastVisited.value
    return cur?.courseId === courseId && cur.weekCode === weekCode
  }

  return {
    lastVisited,
    hydrate,
    markVisited,
    clearVisited,
    isButtonLastVisited,
    isCourseLastVisited,
  }
}
