<script setup lang="ts">
import type { CalendarOptions, EventClickArg } from '@fullcalendar/core'
import dayGridPlugin from '@fullcalendar/daygrid'
import interactionPlugin from '@fullcalendar/interaction'
import idLocale from '@fullcalendar/core/locales/id'
import FullCalendar from '@fullcalendar/vue3'
import type { AcademicCalendarEvent, CalendarCategory } from '#shared/types/domain'
import { formatIndonesianDate } from '#shared/utils/whatsapp-formatter'

const { calendarEvents } = usePortalData()
const categoryFilter = ref<'all' | CalendarCategory>('all')
const selectedEvent = ref<AcademicCalendarEvent | null>(null)
const detailOpen = ref(false)

const filteredEvents = computed(() => {
  if (categoryFilter.value === 'all') return calendarEvents.value
  return calendarEvents.value.filter((ev) => ev.category === categoryFilter.value)
})

const calendarOptions = computed<CalendarOptions>(() => ({
  plugins: [dayGridPlugin, interactionPlugin],
  initialView: 'dayGridMonth',
  locale: idLocale,
  height: 'auto',
  headerToolbar: {
    left: 'prev,next today',
    center: 'title',
    right: '',
  },
  events: filteredEvents.value.map((ev) => ({
    id: String(ev.id),
    title: ev.title,
    start: ev.startDate,
    end: ev.endDate ?? undefined,
    backgroundColor: ev.color,
    borderColor: ev.color,
    extendedProps: ev,
  })),
  eventClick(info: EventClickArg) {
    selectedEvent.value = info.event.extendedProps as AcademicCalendarEvent
    detailOpen.value = true
  },
}))

const categoryOptions: Array<{ value: 'all' | CalendarCategory; label: string }> = [
  { value: 'all', label: 'Semua' },
  { value: 'event', label: 'Event' },
  { value: 'prodi', label: 'Prodi' },
  { value: 'kampus', label: 'Kampus' },
  { value: 'nasional', label: 'Nasional' },
]
</script>

<template>
  <section id="kalender" class="space-y-4 scroll-mt-20">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <div>
        <h2 class="text-lg font-bold tracking-tight">Kalender Akademik</h2>
        <p class="text-xs text-slate-600 dark:text-slate-400">
          Klik agenda pada kalender untuk melihat rincian.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        <UButton
          v-for="opt in categoryOptions"
          :key="opt.value"
          size="xs"
          :color="categoryFilter === opt.value ? 'primary' : 'neutral'"
          :variant="categoryFilter === opt.value ? 'soft' : 'ghost'"
          @click="categoryFilter = opt.value"
        >
          {{ opt.label }}
        </UButton>
      </div>
    </div>

    <UCard>
      <ClientOnly>
        <div class="fc-sikemari text-xs sm:text-sm">
          <FullCalendar :options="calendarOptions" />
        </div>
        <template #fallback>
          <USkeleton class="h-80 w-full rounded-lg" />
        </template>
      </ClientOnly>
    </UCard>

    <UModal v-model:open="detailOpen" :title="selectedEvent?.title ?? 'Detail Event'">
      <template #body>
        <div v-if="selectedEvent" class="space-y-2 text-sm">
          <div class="flex items-center gap-2">
            <UBadge color="neutral" variant="subtle" size="xs" class="uppercase">
              {{ selectedEvent.category }}
            </UBadge>
            <span class="text-xs text-slate-600 dark:text-slate-400">
              {{ formatIndonesianDate(selectedEvent.startDate) }}
              <template v-if="selectedEvent.endDate">
                – {{ formatIndonesianDate(selectedEvent.endDate) }}
              </template>
            </span>
          </div>
          <p v-if="selectedEvent.description" class="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            {{ selectedEvent.description }}
          </p>
          <p v-else class="text-xs text-slate-500">
            Tidak ada keterangan tambahan.
          </p>
        </div>
      </template>
    </UModal>
  </section>
</template>

<style scoped>
.fc-sikemari :deep(.fc-toolbar-title) {
  font-size: 1rem;
  font-weight: 700;
}
.fc-sikemari :deep(.fc-button) {
  font-size: 0.75rem;
  padding: 0.25rem 0.6rem;
}
</style>
