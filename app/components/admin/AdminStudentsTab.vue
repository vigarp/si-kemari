<script setup lang="ts">
import type { ApiSuccess } from '#shared/types/api'
import type { Course } from '#shared/types/domain'
import type { AttendanceStudent } from '~/composables/useAttendance'
import { getWhatsAppLink } from '#shared/utils/phone'
import { parseExcelStudentText } from '#shared/utils/smart-paste'

const { selectedClassId } = useAcademicContext()
const students = ref<AttendanceStudent[]>([])
const courses = ref<Course[]>([])
const searchQuery = ref('')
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
  guestCourseIds: [] as string[],
})

const parsedPreview = computed(() => parseExcelStudentText(pasteText.value))

const filteredStudents = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return students.value
  return students.value.filter(
    (st) => st.fullName.toLowerCase().includes(q) || st.nim.toLowerCase().includes(q),
  )
})

function resetSingleForm(): void {
  singleForm.nim = ''
  singleForm.fullName = ''
  singleForm.phone = ''
  singleForm.memberRole = 'student'
  singleForm.isGuest = false
  singleForm.guestCourseIds = []
}

function openCreateModal(): void {
  resetSingleForm()
  addOpen.value = true
}

function openEditModal(student: AttendanceStudent): void {
  singleForm.nim = student.nim
  singleForm.fullName = student.fullName
  singleForm.phone = student.phone ?? ''
  singleForm.memberRole = student.memberRole
  singleForm.isGuest = student.isGuest
  singleForm.guestCourseIds = [...student.guestCourseIds]
  addOpen.value = true
}

function toggleGuestCourse(courseId: string, checked: boolean | 'indeterminate'): void {
  if (checked === true) {
    if (!singleForm.guestCourseIds.includes(courseId)) {
      singleForm.guestCourseIds.push(courseId)
    }
    return
  }
  singleForm.guestCourseIds = singleForm.guestCourseIds.filter((id) => id !== courseId)
}

function getCourseNames(ids: string[]): string {
  const nameMap = new Map(courses.value.map((c) => [c.id, c.name]))
  return ids.map((id) => nameMap.get(id) ?? id).join(', ')
}

async function loadStudents(): Promise<void> {
  if (!selectedClassId.value) return
  const res = await $fetch<ApiSuccess<{ courses: Course[]; students: AttendanceStudent[] }>>('/api/presensi', {
    query: { classId: selectedClassId.value },
  })
  courses.value = res.data.courses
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
      guestCourseIds: singleForm.isGuest ? singleForm.guestCourseIds : [],
    },
  })
  resetSingleForm()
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
          <UButton size="xs" color="primary" icon="i-lucide-plus" @click="openCreateModal">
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

      <UInput
        v-if="students.length > 0"
        v-model="searchQuery"
        icon="i-lucide-search"
        placeholder="Cari nama atau NIM..."
        size="sm"
        class="w-full"
      />

      <div v-if="students.length === 0" class="text-center py-6 text-xs text-slate-500">
        Belum ada mahasiswa terdaftar pada kelas ini.
      </div>
      <div v-else-if="filteredStudents.length === 0" class="text-center py-6 text-xs text-slate-500">
        Tidak ada mahasiswa yang cocok dengan "{{ searchQuery }}".
      </div>
      <div v-else class="divide-y divide-slate-200 dark:divide-slate-800">
        <div v-for="st in filteredStudents" :key="st.id" class="py-2.5 flex items-center justify-between gap-2">
          <div class="min-w-0 space-y-0.5">
            <div class="flex items-center gap-1.5">
              <span class="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 truncate">{{ st.fullName }}</span>
              <UBadge v-if="st.memberRole === 'pengurus'" color="primary" variant="subtle" size="xs">Pengurus</UBadge>
              <UBadge v-if="st.isGuest" color="warning" variant="outline" size="xs">Revisi</UBadge>
            </div>
            <div class="flex items-center gap-2 font-mono text-xs text-slate-500">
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
            <p
              v-if="st.isGuest && st.guestCourseIds.length > 0"
              class="text-xs text-amber-600 dark:text-amber-400 truncate"
            >
              Matkul: {{ getCourseNames(st.guestCourseIds) }}
            </p>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <UButton icon="i-lucide-pencil" color="neutral" variant="ghost" size="xs" aria-label="Edit mahasiswa" @click="openEditModal(st)" />
            <UButton icon="i-lucide-trash-2" color="error" variant="ghost" size="xs" aria-label="Hapus dari kelas" @click="handleRemove(st.id)" />
          </div>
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
          <div
            v-if="singleForm.isGuest"
            class="space-y-2 rounded-lg border border-slate-200 dark:border-slate-800 p-2.5"
          >
            <p class="text-[11px] text-slate-600 dark:text-slate-400">
              Pilih mata kuliah yang diikuti (otomatis difilter di m-Hadir). Kosongkan jika ikut semua matkul.
            </p>
            <p v-if="courses.length === 0" class="text-[11px] text-slate-500 italic">
              Belum ada mata kuliah pada kelas ini.
            </p>
            <div v-else class="max-h-44 overflow-y-auto space-y-2 pr-1">
              <UCheckbox
                v-for="course in courses"
                :key="course.id"
                :model-value="singleForm.guestCourseIds.includes(course.id)"
                :label="course.code ? `${course.code} — ${course.name}` : course.name"
                @update:model-value="toggleGuestCourse(course.id, $event)"
              />
            </div>
          </div>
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
