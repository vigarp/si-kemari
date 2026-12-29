<script setup lang="ts">
import type { ApiSuccess } from '#shared/types/api'
import type { AcademicCalendarEvent, CalendarCategory } from '#shared/types/domain'
import { formatIndonesianDate } from '#shared/utils/whatsapp-formatter'

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const

const CATEGORY_META: Record<
  CalendarCategory,
  { label: string; color: 'info' | 'secondary' | 'success' | 'error' }
> = {
  event: { label: 'Event', color: 'info' },
  prodi: { label: 'Prodi', color: 'secondary' },
  kampus: { label: 'Kampus', color: 'success' },
  nasional: { label: 'Nasional', color: 'error' },
}

const { selectedSemesterId, selectedClassId } = useAcademicContext()
const events = ref<AcademicCalendarEvent[]>([])

function formatMonthHeading(monthKey: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey)
  if (!match) return monthKey
  const monthIdx = Number(match[2]) - 1
  const monthName = MONTH_NAMES[monthIdx]
  return monthName ? `${monthName} ${match[1]}` : monthKey
}

function formatEventDateRange(ev: AcademicCalendarEvent): string {
  const startLabel = formatIndonesianDate(ev.startDate) || ev.startDate
  if (!ev.endDate) return startLabel
  const endLabel = formatIndonesianDate(ev.endDate) || ev.endDate
  return `${startLabel} – ${endLabel}`
}

const groupedEvents = computed(() => {
  const sorted = [...events.value].sort((a, b) => a.startDate.localeCompare(b.startDate))
  const groups = new Map<string, AcademicCalendarEvent[]>()

  for (const ev of sorted) {
    const key = ev.startDate.slice(0, 7)
    const list = groups.get(key) ?? []
    list.push(ev)
    groups.set(key, list)
  }

  return Array.from(groups.entries()).map(([key, items]) => ({
    key,
    label: formatMonthHeading(key),
    items,
  }))
})

const form = reactive({
  title: '',
  category: 'event' as CalendarCategory,
  startDate: '',
  endDate: '',
  description: '',
  scopeClass: false,
})

async function loadEvents(): Promise<void> {
  if (!selectedSemesterId.value) return
  const res = await $fetch<ApiSuccess<AcademicCalendarEvent[]>>('/api/calendar', {
    query: { semesterId: selectedSemesterId.value },
  })
  events.value = res.data
}

async function saveEvent(): Promise<void> {
  if (!selectedSemesterId.value) return
  await $fetch('/api/calendar', {
    method: 'POST',
    body: {
      semesterId: selectedSemesterId.value,
      classId: form.scopeClass ? selectedClassId.value : null,
      title: form.title.trim(),
      category: form.category,
      startDate: form.startDate,
      endDate: form.endDate || null,
      description: form.description.trim() || null,
    },
  })
  form.title = ''
  form.startDate = ''
  form.endDate = ''
  form.description = ''
  await loadEvents()
}

async function removeEvent(id: number): Promise<void> {
  await $fetch(`/api/calendar/${id}`, { method: 'DELETE' })
  await loadEvents()
}

watch(selectedSemesterId, loadEvents)
onMounted(loadEvents)
</script>

<template>
  <UCard>
    <template #header>
      <h2 class="text-sm font-bold">Kalender Akademik ({{ events.length }})</h2>
    </template>
    <div class="space-y-4">
      <form class="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end" @submit.prevent="saveEvent">
        <UFormField label="Judul Event" class="sm:col-span-4">
          <UInput v-model="form.title" size="sm" class="w-full" required />
        </UFormField>
        <UFormField label="Kategori" class="sm:col-span-2">
          <USelect
            v-model="form.category"
            :items="[
              { label: 'Event', value: 'event' },
              { label: 'Prodi', value: 'prodi' },
              { label: 'Kampus', value: 'kampus' },
              { label: 'Nasional', value: 'nasional' },
            ]"
            size="sm"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Mulai" class="sm:col-span-2">
          <UInput v-model="form.startDate" type="date" size="sm" class="w-full" required />
        </UFormField>
        <UFormField label="Selesai" class="sm:col-span-2">
          <UInput v-model="form.endDate" type="date" size="sm" class="w-full" />
        </UFormField>
        <div class="sm:col-span-2">
          <UButton type="submit" size="sm" color="primary" block>Tambah</UButton>
        </div>
      </form>

      <div v-if="groupedEvents.length === 0" class="text-center py-6 text-xs text-slate-500">
        Belum ada event kalender pada semester ini.
      </div>

      <div v-else class="space-y-4">
        <section
          v-for="group in groupedEvents"
          :key="group.key"
          class="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden"
        >
          <div class="px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div class="flex items-center gap-1.5">
              <UIcon name="i-lucide-calendar" class="w-4 h-4 text-primary-500 shrink-0" />
              <h3 class="text-xs font-bold tracking-wide uppercase text-slate-700 dark:text-slate-200">
                {{ group.label }}
              </h3>
            </div>
            <UBadge color="neutral" variant="subtle" size="xs">
              {{ group.items.length }} event
            </UBadge>
          </div>

          <div class="divide-y divide-slate-200 dark:divide-slate-800">
            <div
              v-for="ev in group.items"
              :key="ev.id"
              class="px-3.5 py-2.5 flex items-center justify-between gap-3"
            >
              <div class="min-w-0 space-y-0.5">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {{ ev.title }}
                  </span>
                  <UBadge
                    :color="CATEGORY_META[ev.category].color"
                    variant="subtle"
                    size="xs"
                  >
                    {{ CATEGORY_META[ev.category].label }}
                  </UBadge>
                </div>
                <div class="text-xs text-slate-500 dark:text-slate-400">
                  {{ formatEventDateRange(ev) }}
                </div>
              </div>
              <UButton
                icon="i-lucide-trash-2"
                color="error"
                variant="ghost"
                size="xs"
                aria-label="Hapus event"
                @click="removeEvent(ev.id)"
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  </UCard>
</template>
