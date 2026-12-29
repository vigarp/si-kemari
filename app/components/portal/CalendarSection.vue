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
  buttonText: {
    today: 'Hari Ini',
  },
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
.fc-sikemari {
  --fc-border-color: #e2e8f0;
  --fc-page-bg-color: transparent;
  --fc-neutral-bg-color: #f8fafc;
  --fc-neutral-text-color: #64748b;
  --fc-today-bg-color: rgba(59, 130, 246, 0.08);
  --fc-button-bg-color: #ffffff;
  --fc-button-border-color: #cbd5e1;
  --fc-button-text-color: #334155;
  --fc-button-hover-bg-color: #f1f5f9;
  --fc-button-hover-border-color: #94a3b8;
  --fc-button-active-bg-color: #e2e8f0;
  --fc-button-active-border-color: #64748b;
}

:global(.dark) .fc-sikemari {
  --fc-border-color: rgba(148, 163, 184, 0.18);
  --fc-page-bg-color: transparent;
  --fc-neutral-bg-color: rgba(30, 41, 59, 0.6);
  --fc-neutral-text-color: #94a3b8;
  --fc-today-bg-color: rgba(250, 204, 21, 0.12);
  --fc-button-bg-color: #0f172a;
  --fc-button-border-color: rgba(148, 163, 184, 0.25);
  --fc-button-text-color: #e2e8f0;
  --fc-button-hover-bg-color: #1e293b;
  --fc-button-hover-border-color: rgba(148, 163, 184, 0.4);
  --fc-button-active-bg-color: #1e293b;
  --fc-button-active-border-color: #64748b;
}

.fc-sikemari :deep(.fc-toolbar-title) {
  font-size: 1rem;
  font-weight: 700;
}

.fc-sikemari :deep(.fc-theme-standard .fc-scrollgrid),
.fc-sikemari :deep(.fc-theme-standard td),
.fc-sikemari :deep(.fc-theme-standard th) {
  border-color: var(--fc-border-color);
}

.fc-sikemari :deep(.fc-col-header-cell) {
  background-color: #f8fafc;
  color: #334155;
  padding: 0.45rem 0;
  font-weight: 600;
}

:global(.dark) .fc-sikemari :deep(.fc-col-header-cell) {
  background-color: rgba(30, 41, 59, 0.75);
  color: #e2e8f0;
}

.fc-sikemari :deep(.fc-col-header-cell-cushion) {
  color: inherit;
  text-decoration: none;
}

.fc-sikemari :deep(.fc-daygrid-day-number) {
  color: #334155;
  padding: 0.35rem 0.5rem;
  font-size: 0.75rem;
  text-decoration: none;
}

:global(.dark) .fc-sikemari :deep(.fc-daygrid-day-number) {
  color: #cbd5e1;
}

.fc-sikemari :deep(.fc-day-other .fc-daygrid-day-number) {
  opacity: 0.45;
}

.fc-sikemari :deep(.fc-day-today .fc-daygrid-day-number) {
  background-color: #2563eb;
  color: #ffffff;
  border-radius: 9999px;
  min-width: 1.5rem;
  height: 1.5rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin: 0.2rem;
  padding: 0 0.35rem;
  font-weight: 600;
}

.fc-sikemari :deep(.fc-button) {
  border-radius: 0.375rem;
  font-size: 0.75rem;
  font-weight: 500;
  padding: 0.3rem 0.65rem;
  box-shadow: none;
}

.fc-sikemari :deep(.fc-button:focus) {
  box-shadow: none;
}

.fc-sikemari :deep(.fc-daygrid-event) {
  border-radius: 0.375rem;
  padding: 0.1rem 0.35rem;
  font-size: 0.7rem;
  font-weight: 500;
  cursor: pointer;
}

:global(.dark) .fc-sikemari :deep(.fc-popover) {
  background-color: #0f172a;
  border-color: rgba(148, 163, 184, 0.25);
}

:global(.dark) .fc-sikemari :deep(.fc-popover-header) {
  background-color: #1e293b;
  color: #e2e8f0;
}
</style>
