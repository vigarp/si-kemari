<script setup lang="ts">
import type { ApiSuccess } from '#shared/types/api'
import type { AgendaItem, DeadlineType } from '#shared/types/domain'
import { getPekanLabel } from '#shared/utils/week'

const { selectedClassId } = useAcademicContext()
const agendas = ref<AgendaItem[]>([])
const modalOpen = ref(false)
const editingId = ref<number | null>(null)

const form = reactive({
  weekCode: 'I',
  meetingNo: null as number | null,
  courseNameSnapshot: '',
  title: '',
  description: '',
  deadlineType: 'week_only' as DeadlineType,
  deadlineDate: '',
  deadlineTime: '23:59',
})

async function loadAgendas(): Promise<void> {
  if (!selectedClassId.value) return
  const res = await $fetch<ApiSuccess<AgendaItem[]>>('/api/agenda', {
    query: { classId: selectedClassId.value, all: 'true' },
  })
  agendas.value = res.data
}

function openCreate(): void {
  editingId.value = null
  form.weekCode = 'I'
  form.meetingNo = null
  form.courseNameSnapshot = ''
  form.title = ''
  form.description = ''
  form.deadlineType = 'week_only'
  form.deadlineDate = ''
  form.deadlineTime = '23:59'
  modalOpen.value = true
}

function openEdit(item: AgendaItem): void {
  editingId.value = item.id
  form.weekCode = item.weekCode
  form.meetingNo = item.meetingNo
  form.courseNameSnapshot = item.courseNameSnapshot
  form.title = item.title
  form.description = item.description ?? ''
  form.deadlineType = item.deadlineType
  form.deadlineDate = item.deadlineDate ?? ''
  form.deadlineTime = item.deadlineTime ?? '23:59'
  modalOpen.value = true
}

async function handleSave(): Promise<void> {
  if (!selectedClassId.value) return
  const payload = {
    classId: selectedClassId.value,
    weekCode: form.weekCode,
    meetingNo: form.meetingNo,
    courseNameSnapshot: form.courseNameSnapshot.trim(),
    title: form.title.trim(),
    description: form.description.trim() || null,
    deadlineType: form.deadlineType,
    deadlineDate: form.deadlineType === 'week_only' ? null : (form.deadlineDate || null),
    deadlineTime: form.deadlineType === 'datetime' ? (form.deadlineTime || null) : null,
  }
  if (editingId.value) {
    await $fetch(`/api/agenda/${editingId.value}`, { method: 'PUT', body: payload })
  } else {
    await $fetch('/api/agenda', { method: 'POST', body: payload })
  }
  modalOpen.value = false
  await loadAgendas()
}

async function handleDelete(id: number): Promise<void> {
  await $fetch(`/api/agenda/${id}`, { method: 'DELETE' })
  await loadAgendas()
}

watch(selectedClassId, loadAgendas)
onMounted(loadAgendas)
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex items-center justify-between">
        <h2 class="text-sm font-bold">Agenda &amp; Tugas</h2>
        <UButton size="xs" color="primary" icon="i-lucide-plus" @click="openCreate">
          Tambah Agenda
        </UButton>
      </div>
    </template>

    <div v-if="agendas.length === 0" class="text-center py-6 text-xs text-slate-500">
      Belum ada agenda untuk kelas ini.
    </div>
    <div v-else class="divide-y divide-slate-200 dark:divide-slate-800">
      <div v-for="item in agendas" :key="item.id" class="py-2.5 flex items-start justify-between gap-2 text-xs">
        <div class="space-y-0.5">
          <div class="flex items-center gap-1.5">
            <UBadge color="primary" variant="subtle" size="xs">{{ getPekanLabel(item.weekCode) }}</UBadge>
            <span class="font-medium text-slate-500">{{ item.courseNameSnapshot }}</span>
          </div>
          <div class="font-semibold text-sm">{{ item.title }}</div>
        </div>
        <div class="flex gap-1 shrink-0">
          <UButton icon="i-lucide-pencil" color="neutral" variant="ghost" size="xs" aria-label="Edit agenda" @click="openEdit(item)" />
          <UButton icon="i-lucide-trash-2" color="error" variant="ghost" size="xs" aria-label="Hapus agenda" @click="handleDelete(item.id)" />
        </div>
      </div>
    </div>

    <UModal v-model:open="modalOpen" :title="editingId ? 'Edit Agenda' : 'Tambah Agenda'">
      <template #body>
        <form class="space-y-3" @submit.prevent="handleSave">
          <div class="grid grid-cols-2 gap-2">
            <UFormField label="Pekan (I-XIV / UTS / UAS)">
              <UInput v-model="form.weekCode" class="w-full" required />
            </UFormField>
            <UFormField label="Pertemuan">
              <UInput v-model.number="form.meetingNo" type="number" min="1" max="25" class="w-full" />
            </UFormField>
          </div>
          <UFormField label="Mata Kuliah">
            <UInput v-model="form.courseNameSnapshot" class="w-full" required />
          </UFormField>
          <UFormField label="Judul">
            <UInput v-model="form.title" class="w-full" required />
          </UFormField>
          <UFormField label="Keterangan">
            <UTextarea v-model="form.description" :rows="2" class="w-full" />
          </UFormField>
          <UFormField label="Model Tenggat">
            <USelect
              v-model="form.deadlineType"
              :items="[
                { label: 'By Pekan', value: 'week_only' },
                { label: 'Hanya Tanggal', value: 'date_only' },
                { label: 'Tanggal & Jam', value: 'datetime' },
              ]"
              class="w-full"
            />
          </UFormField>
          <div v-if="form.deadlineType !== 'week_only'" class="grid grid-cols-2 gap-2">
            <UFormField label="Tanggal">
              <UInput v-model="form.deadlineDate" type="date" class="w-full" />
            </UFormField>
            <UFormField v-if="form.deadlineType === 'datetime'" label="Jam">
              <UInput v-model="form.deadlineTime" type="time" class="w-full" />
            </UFormField>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <UButton type="button" color="neutral" variant="ghost" size="sm" @click="modalOpen = false">Batal</UButton>
            <UButton type="submit" color="primary" size="sm">Simpan</UButton>
          </div>
        </form>
      </template>
    </UModal>
  </UCard>
</template>
