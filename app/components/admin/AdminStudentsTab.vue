<script setup lang="ts">
import type { ApiSuccess } from '#shared/types/api'
import type { AttendanceStudent } from '~/composables/useAttendance'
import { getWhatsAppLink } from '#shared/utils/phone'
import { parseExcelStudentText } from '#shared/utils/smart-paste'

const { selectedClassId } = useAcademicContext()
const students = ref<AttendanceStudent[]>([])
const addOpen = ref(false)
const pasteOpen = ref(false)
const pasteText = ref('')
const feedback = ref<{ type: 'success' | 'error'; text: string } | null>(null)

const singleForm = reactive({
  nim: '',
  fullName: '',
  phone: '',
  memberRole: 'student' as 'pengurus' | 'student',
  isGuest: false,
})

const parsedPreview = computed(() => parseExcelStudentText(pasteText.value))

async function loadStudents(): Promise<void> {
  if (!selectedClassId.value) return
  const res = await $fetch<ApiSuccess<{ students: AttendanceStudent[] }>>('/api/presensi', {
    query: { classId: selectedClassId.value },
  })
  students.value = res.data.students
}

async function handleSaveSingle(): Promise<void> {
  if (!selectedClassId.value) return
  await $fetch('/api/admin/students', {
    method: 'POST',
    body: {
      classId: selectedClassId.value,
      nim: singleForm.nim.trim(),
      fullName: singleForm.fullName.trim(),
      phone: singleForm.phone.trim() || null,
      memberRole: singleForm.memberRole,
      isGuest: singleForm.isGuest,
    },
  })
  singleForm.nim = ''
  singleForm.fullName = ''
  singleForm.phone = ''
  addOpen.value = false
  feedback.value = { type: 'success', text: 'Data mahasiswa berhasil disimpan.' }
  await loadStudents()
}

async function handleSaveBulk(): Promise<void> {
  if (!selectedClassId.value || parsedPreview.value.length === 0) return
  const res = await $fetch<{ message: string }>('/api/admin/students', {
    method: 'POST',
    body: {
      classId: selectedClassId.value,
      students: parsedPreview.value,
    },
  })
  pasteText.value = ''
  pasteOpen.value = false
  feedback.value = { type: 'success', text: res.message }
  await loadStudents()
}

async function handleRemove(userId: string): Promise<void> {
  if (!selectedClassId.value) return
  await $fetch(`/api/admin/students/${userId}`, {
    method: 'DELETE',
    query: { classId: selectedClassId.value },
  })
  await loadStudents()
}

watch(selectedClassId, loadStudents)
onMounted(loadStudents)
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-sm font-bold">Data Mahasiswa ({{ students.length }})</h2>
        <div class="flex gap-2">
          <UButton size="xs" color="neutral" variant="soft" icon="i-lucide-clipboard-paste" @click="pasteOpen = true">
            Smart Paste
          </UButton>
          <UButton size="xs" color="primary" icon="i-lucide-plus" @click="addOpen = true">
            Tambah
          </UButton>
        </div>
      </div>
    </template>

    <div class="space-y-3">
      <UAlert
        v-if="feedback"
        :color="feedback.type === 'success' ? 'success' : 'error'"
        variant="subtle"
        :description="feedback.text"
      />

      <div v-if="students.length === 0" class="text-center py-6 text-xs text-slate-500">
        Belum ada mahasiswa terdaftar pada kelas ini.
      </div>
      <div v-else class="divide-y divide-slate-200 dark:divide-slate-800 max-h-96 overflow-y-auto">
        <div v-for="st in students" :key="st.id" class="py-2 flex items-center justify-between gap-2 text-xs">
          <div class="min-w-0">
            <div class="flex items-center gap-1.5">
              <span class="font-medium truncate">{{ st.fullName }}</span>
              <UBadge v-if="st.memberRole === 'pengurus'" color="primary" variant="subtle" size="xs">Pengurus</UBadge>
              <UBadge v-if="st.isGuest" color="warning" variant="outline" size="xs">Revisi</UBadge>
            </div>
            <div class="flex items-center gap-2 font-mono text-[11px] text-slate-500">
              <span>{{ st.nim }}</span>
              <a
                v-if="getWhatsAppLink(st.phone)"
                :href="getWhatsAppLink(st.phone)!"
                target="_blank"
                rel="noopener noreferrer"
                class="text-emerald-600 dark:text-emerald-400 underline"
              >
                WA
              </a>
            </div>
          </div>
          <UButton icon="i-lucide-trash-2" color="error" variant="ghost" size="xs" aria-label="Hapus dari kelas" @click="handleRemove(st.id)" />
        </div>
      </div>
    </div>

    <UModal v-model:open="addOpen" title="Tambah / Perbarui Mahasiswa">
      <template #body>
        <form class="space-y-3" @submit.prevent="handleSaveSingle">
          <UFormField label="NIM">
            <UInput v-model="singleForm.nim" class="w-full" required />
          </UFormField>
          <UFormField label="Nama Lengkap">
            <UInput v-model="singleForm.fullName" class="w-full" required />
          </UFormField>
          <UFormField label="Nomor WhatsApp">
            <UInput v-model="singleForm.phone" placeholder="0812xxxxxxxx" class="w-full" />
          </UFormField>
          <UFormField label="Peran di Kelas">
            <USelect
              v-model="singleForm.memberRole"
              :items="[
                { label: 'Mahasiswa', value: 'student' },
                { label: 'Pengurus', value: 'pengurus' },
              ]"
              class="w-full"
            />
          </UFormField>
          <UCheckbox v-model="singleForm.isGuest" label="Mahasiswa revisi / tamu" />
          <div class="flex justify-end gap-2 pt-2">
            <UButton type="button" color="neutral" variant="ghost" size="sm" @click="addOpen = false">Batal</UButton>
            <UButton type="submit" color="primary" size="sm">Simpan</UButton>
          </div>
        </form>
      </template>
    </UModal>

    <UModal v-model:open="pasteOpen" title="Smart Paste Mahasiswa (Excel / CSV / TSV)">
      <template #body>
        <div class="space-y-3">
          <UTextarea
            v-model="pasteText"
            :rows="6"
            placeholder="Tempel baris dari Excel, contoh: 251011700310[Tab]ADAM LUBIS[Tab]081234567890"
            class="w-full font-mono text-xs"
          />
          <p class="text-xs text-slate-600 dark:text-slate-400">
            Terdeteksi <strong>{{ parsedPreview.length }}</strong> baris valid (password akun yang sudah ada tidak akan tertimpa).
          </p>
          <div class="flex justify-end gap-2">
            <UButton color="neutral" variant="ghost" size="sm" @click="pasteOpen = false">Batal</UButton>
            <UButton color="primary" size="sm" :disabled="parsedPreview.length === 0" @click="handleSaveBulk">
              Impor {{ parsedPreview.length }} Mahasiswa
            </UButton>
          </div>
        </div>
      </template>
    </UModal>
  </UCard>
</template>
