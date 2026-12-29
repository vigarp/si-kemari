import type { ApiSuccess } from '#shared/types/api'
import type {
  AcademicCalendarEvent,
  AgendaItem,
  Course,
  ScheduleWeek,
} from '#shared/types/domain'
import { computeActiveWeekInfo } from '#shared/utils/week'

interface SchedulePayload {
  classId: string | null
  courses: Course[]
  weeks: ScheduleWeek[]
}

export function usePortalData() {
  const { selectedClassId, selectedSemesterId } = useAcademicContext()

  const courses = useState<Course[]>('portal:courses', () => [])
  const weeks = useState<ScheduleWeek[]>('portal:weeks', () => [])
  const agendas = useState<AgendaItem[]>('portal:agendas', () => [])
  const calendarEvents = useState<AcademicCalendarEvent[]>('portal:calendar', () => [])
  const loading = useState<boolean>('portal:loading', () => false)
  const selectedWeekIndex = useState<number>('portal:selectedWeekIndex', () => 0)

  const activeWeekInfo = computed(() => computeActiveWeekInfo(weeks.value))
  const activeWeek = computed(() => weeks.value[activeWeekInfo.value.detectedIndex] ?? null)
  const currentWeek = computed(() => weeks.value[selectedWeekIndex.value] ?? null)
  const totalSks = computed(() => courses.value.reduce((sum, c) => sum + c.sks, 0))

  async function refreshPortalData(): Promise<void> {
    loading.value = true
    try {
      const classParam = selectedClassId.value ? { classId: selectedClassId.value } : {}
      const calParams: Record<string, string> = {}
      if (selectedSemesterId.value) calParams.semesterId = selectedSemesterId.value
      if (selectedClassId.value) calParams.classId = selectedClassId.value

      const [scheduleRes, agendaRes, calendarRes] = await Promise.all([
        $fetch<ApiSuccess<SchedulePayload>>('/api/schedule', { query: classParam }),
        $fetch<ApiSuccess<AgendaItem[]>>('/api/agenda', { query: { ...classParam, all: 'true' } }),
        $fetch<ApiSuccess<AcademicCalendarEvent[]>>('/api/calendar', { query: calParams }),
      ])

      courses.value = scheduleRes.data.courses
      weeks.value = scheduleRes.data.weeks
      agendas.value = agendaRes.data
      calendarEvents.value = calendarRes.data

      const detected = computeActiveWeekInfo(weeks.value).detectedIndex
      selectedWeekIndex.value = Math.min(Math.max(detected, 0), Math.max(weeks.value.length - 1, 0))
    } catch {
      courses.value = []
      weeks.value = []
      agendas.value = []
      calendarEvents.value = []
    } finally {
      loading.value = false
    }
  }

  function prevWeek(): void {
    if (selectedWeekIndex.value > 0) {
      selectedWeekIndex.value -= 1
    }
  }

  function nextWeek(): void {
    if (selectedWeekIndex.value < weeks.value.length - 1) {
      selectedWeekIndex.value += 1
    }
  }

  return {
    courses,
    weeks,
    agendas,
    calendarEvents,
    loading,
    selectedWeekIndex,
    activeWeekInfo,
    activeWeek,
    currentWeek,
    totalSks,
    refreshPortalData,
    prevWeek,
    nextWeek,
  }
}
