<script setup lang="ts">
import type { ApiSuccess } from '#shared/types/api'
import type { Course, Lecturer } from '#shared/types/domain'

const { selectedClassId } = useAcademicContext()
const courses = ref<Course[]>([])
const lecturers = ref<Lecturer[]>([])

const NO_LECTURER_VALUE = '__none__'

const courseForm = reactive({
  code: '',
  name: '',
  sks: 2,
  groupNo: 1,
  timeSlot: '',
  room: '',
  lecturerId: NO_LECTURER_VALUE,
})
const lecturerForm = reactive({ name: '', phone: '', email: '' })

const lecturerOptions = computed(() => [
  { label: 'Tanpa Dosen', value: NO_LECTURER_VALUE },
  ...lecturers.value.map((l) => ({ label: l.name, value: l.id })),
])

async function loadAll(): Promise<void> {
  const [lecRes, schRes] = await Promise.all([
    $fetch<ApiSuccess<Lecturer[]>>('/api/admin/lecturers'),
    selectedClassId.value
      ? $fetch<ApiSuccess<{ courses: Course[] }>>('/api/schedule', { query: { classId: selectedClassId.value } })
      : Promise.resolve({ success: true as const, data: { courses: [] as Course[] } }),
  ])
  lecturers.value = lecRes.data
  courses.value = schRes.data.courses
}

async function saveCourse(): Promise<void> {
  if (!selectedClassId.value) return
  await $fetch('/api/admin/courses', {
    method: 'POST',
    body: {
      classId: selectedClassId.value,
      code: courseForm.code || null,
      name: courseForm.name.trim(),
      sks: Number(courseForm.sks),
      groupNo: Number(courseForm.groupNo) || null,
      timeSlot: courseForm.timeSlot || null,
      room: courseForm.room || null,
      lecturerId:
        courseForm.lecturerId && courseForm.lecturerId !== NO_LECTURER_VALUE
          ? courseForm.lecturerId
          : null,
    },
  })
  courseForm.code = ''
  courseForm.name = ''
  courseForm.timeSlot = ''
  courseForm.room = ''
  courseForm.lecturerId = NO_LECTURER_VALUE
  await loadAll()
}

async function removeCourse(id: string): Promise<void> {
  await $fetch(`/api/admin/courses/${id}`, { method: 'DELETE' })
  await loadAll()
}

async function saveLecturer(): Promise<void> {
  await $fetch('/api/admin/lecturers', {
    method: 'POST',
    body: {
      name: lecturerForm.name.trim(),
      phone: lecturerForm.phone || null,
      email: lecturerForm.email || null,
    },
  })
  lecturerForm.name = ''
  lecturerForm.phone = ''
  lecturerForm.email = ''
  await loadAll()
}

async function removeLecturer(id: string): Promise<void> {
  await $fetch(`/api/admin/lecturers/${id}`, { method: 'DELETE' })
  await loadAll()
}

watch(selectedClassId, loadAll)
onMounted(loadAll)
</script>

<template>
  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
    <UCard>
      <template #header>
        <h2 class="text-sm font-bold">Mata Kuliah ({{ courses.length }})</h2>
      </template>
      <div class="space-y-3">
        <form class="space-y-2" @submit.prevent="saveCourse">
          <div class="grid grid-cols-3 gap-2">
            <UInput v-model="courseForm.code" placeholder="Kode MK" size="sm" class="col-span-2" />
            <UInput v-model.number="courseForm.sks" type="number" min="1" max="6" placeholder="SKS" size="sm" />
          </div>
          <UInput v-model="courseForm.name" placeholder="Nama Mata Kuliah" size="sm" class="w-full" required />
          <div class="grid grid-cols-2 gap-2">
            <UInput v-model="courseForm.timeSlot" placeholder="07.40 - 09.20" size="sm" />
            <UInput v-model="courseForm.room" placeholder="Ruang (cth: V.931)" size="sm" />
          </div>
          <USelect v-model="courseForm.lecturerId" :items="lecturerOptions" size="sm" class="w-full" />
          <div class="flex justify-end">
            <UButton type="submit" size="xs" color="primary">Simpan MK</UButton>
          </div>
        </form>

        <div class="divide-y divide-slate-200 dark:divide-slate-800 pt-2">
          <div v-for="c in courses" :key="c.id" class="py-2 flex items-center justify-between gap-2 text-xs">
            <div class="min-w-0">
              <div class="font-semibold truncate">{{ c.name }}</div>
              <div class="text-[11px] text-slate-500">
                {{ c.code ?? '-' }} · {{ c.sks }} SKS{{ c.room ? ` · ${c.room}` : '' }}{{ c.lecturerName ? ` · ${c.lecturerName}` : '' }}
              </div>
            </div>
            <UButton icon="i-lucide-trash-2" color="error" variant="ghost" size="xs" aria-label="Hapus mata kuliah" @click="removeCourse(c.id)" />
          </div>
        </div>
      </div>
    </UCard>

    <UCard>
      <template #header>
        <h2 class="text-sm font-bold">Data Dosen ({{ lecturers.length }})</h2>
      </template>
      <div class="space-y-3">
        <form class="space-y-2" @submit.prevent="saveLecturer">
          <UInput v-model="lecturerForm.name" placeholder="Nama & Gelar Dosen" size="sm" class="w-full" required />
          <div class="grid grid-cols-2 gap-2">
            <UInput v-model="lecturerForm.phone" placeholder="WA (0812...)" size="sm" />
            <UInput v-model="lecturerForm.email" type="email" placeholder="Email" size="sm" />
          </div>
          <div class="flex justify-end">
            <UButton type="submit" size="xs" color="primary">Simpan Dosen</UButton>
          </div>
        </form>

        <div class="divide-y divide-slate-200 dark:divide-slate-800 pt-2">
          <div v-for="l in lecturers" :key="l.id" class="py-2 flex items-center justify-between gap-2 text-xs">
            <div class="min-w-0">
              <div class="font-semibold truncate">{{ l.name }}</div>
              <div class="text-[11px] text-slate-500">{{ l.phone ?? l.email ?? '-' }}</div>
            </div>
            <UButton icon="i-lucide-trash-2" color="error" variant="ghost" size="xs" aria-label="Hapus dosen" @click="removeLecturer(l.id)" />
          </div>
        </div>
      </div>
    </UCard>
  </div>
</template>
