import type { ApiSuccess } from '#shared/types/api'
import type { AcademicContext, ClassGroup, Semester } from '#shared/types/domain'

const CONTEXT_STORAGE_KEY = 'sikemari_context'

interface SavedContext {
  semesterId?: string
  classId?: string
}

function readSavedContext(): SavedContext | null {
  if (!import.meta.client) return null
  try {
    const raw = localStorage.getItem(CONTEXT_STORAGE_KEY)
    return raw ? (JSON.parse(raw) as SavedContext) : null
  } catch {
    return null
  }
}

function persistContext(semesterId: string | null, classId: string | null): void {
  if (!import.meta.client) return
  try {
    localStorage.setItem(CONTEXT_STORAGE_KEY, JSON.stringify({ semesterId, classId }))
  } catch {
    // ignore storage quota errors
  }
}

export function useAcademicContext() {
  const semesters = useState<Semester[]>('ctx:semesters', () => [])
  const classes = useState<ClassGroup[]>('ctx:classes', () => [])
  const selectedSemesterId = useState<string | null>('ctx:semesterId', () => null)
  const selectedClassId = useState<string | null>('ctx:classId', () => null)
  const loaded = useState<boolean>('ctx:loaded', () => false)

  const selectedSemester = computed(
    () => semesters.value.find((s) => s.id === selectedSemesterId.value) ?? null,
  )

  const availableClasses = computed(() => {
    if (!selectedSemesterId.value) return classes.value
    return classes.value.filter((c) => c.semesterId === selectedSemesterId.value)
  })

  const selectedClass = computed(
    () => classes.value.find((c) => c.id === selectedClassId.value) ?? null,
  )

  function applyDefaultSelection(ctx: AcademicContext): void {
    const saved = readSavedContext()
    const validSavedSemester = saved?.semesterId
      ? ctx.semesters.find((s) => s.id === saved.semesterId)
      : undefined
    const semesterId = validSavedSemester?.id ?? ctx.defaultSemesterId

    const validSavedClass = saved?.classId
      ? ctx.classes.find((c) => c.id === saved.classId && (!semesterId || c.semesterId === semesterId))
      : undefined
    const fallbackClass = semesterId
      ? ctx.classes.find((c) => c.semesterId === semesterId)
      : undefined
    const classId = validSavedClass?.id ?? fallbackClass?.id ?? ctx.defaultClassId

    selectedSemesterId.value = semesterId
    selectedClassId.value = classId
  }

  async function fetchContext(force = false): Promise<void> {
    if (loaded.value && !force) return
    try {
      const res = await $fetch<ApiSuccess<AcademicContext>>('/api/context')
      semesters.value = res.data.semesters
      classes.value = res.data.classes
      if (!selectedSemesterId.value || force) {
        applyDefaultSelection(res.data)
      }
      loaded.value = true
    } catch {
      loaded.value = true
    }
  }

  function selectSemester(semesterId: string): void {
    selectedSemesterId.value = semesterId
    const firstClass = classes.value.find((c) => c.semesterId === semesterId) ?? null
    selectedClassId.value = firstClass?.id ?? null
    persistContext(selectedSemesterId.value, selectedClassId.value)
  }

  function selectClass(classId: string): void {
    selectedClassId.value = classId
    const matched = classes.value.find((c) => c.id === classId)
    if (matched) selectedSemesterId.value = matched.semesterId
    persistContext(selectedSemesterId.value, selectedClassId.value)
  }

  return {
    semesters,
    classes,
    availableClasses,
    selectedSemesterId,
    selectedClassId,
    selectedSemester,
    selectedClass,
    loaded,
    fetchContext,
    selectSemester,
    selectClass,
  }
}
