<script setup lang="ts">
import type { ApiSuccess } from '#shared/types/api'
import type { AcademicCalendarEvent, CalendarCategory } from '#shared/types/domain'

const { selectedSemesterId, selectedClassId } = useAcademicContext()
const events = ref<AcademicCalendarEvent[]>([])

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

      <div class="divide-y divide-slate-200 dark:divide-slate-800">
        <div v-for="ev in events" :key="ev.id" class="py-2 flex items-center justify-between gap-2 text-xs">
          <div>
            <div class="font-semibold">{{ ev.title }}</div>
            <div class="text-[11px] text-slate-500">
              {{ ev.startDate }}{{ ev.endDate ? ` – ${ev.endDate}` : '' }} · {{ ev.category }}
            </div>
          </div>
          <UButton icon="i-lucide-trash-2" color="error" variant="ghost" size="xs" aria-label="Hapus event" @click="removeEvent(ev.id)" />
        </div>
      </div>
    </div>
  </UCard>
</template>
