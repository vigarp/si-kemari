<script setup lang="ts">
import type { AttendanceStatus } from '#shared/types/domain'
import { getWhatsAppLink } from '#shared/utils/phone'
import { formatWhatsAppReport, type WhatsAppReportMode } from '#shared/utils/whatsapp-formatter'

definePageMeta({
  middleware: ['admin'],
})

useHead({
  title: 'm-hadir Presensi — SI-KEMARI',
})

const { selectedClass, selectedClassId, fetchContext } = useAcademicContext()
const {
  courses,
  isOnline,
  isSyncing,
  syncError,
  pendingCount,
  fetchRemoteData,
  syncPendingSessions,
  getOrCreateSession,
  updateSessionRecord,
  markAllPresent,
  getStudentsForCourse,
  attachConnectivityListeners,
} = useAttendance()

function todayIso(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const selectedCourseId = ref('')
const selectedDate = ref(todayIso())
const meetingNo = ref(1)
const searchQuery = ref('')
const statusFilter = ref<'all' | AttendanceStatus>('all')

const waModalOpen = ref(false)
const waMode = ref<WhatsAppReportMode>('absent_only')
const waIncludeNim = ref(true)
const waCustomNote = ref('')
const copied = ref(false)

const currentCourse = computed(() =>
  courses.value.find((c) => c.id === selectedCourseId.value) ?? null,
)
const courseStudents = computed(() =>
  selectedCourseId.value ? getStudentsForCourse(selectedCourseId.value) : [],
)
const currentSession = computed(() =>
  selectedCourseId.value && selectedDate.value
    ? getOrCreateSession(selectedCourseId.value, selectedDate.value, meetingNo.value)
    : null,
)

const stats = computed(() => {
  const records = currentSession.value?.records ?? {}
  let present = 0
  let permit = 0
  let sick = 0
  let absent = 0
  for (const st of courseStudents.value) {
    const s = records[st.id] ?? 'present'
    if (s === 'present') present += 1
    else if (s === 'permit') permit += 1
    else if (s === 'sick') sick += 1
    else absent += 1
  }
  return { total: courseStudents.value.length, present, permit, sick, absent }
})

const visibleStudents = computed(() => {
  const records = currentSession.value?.records ?? {}
  const q = searchQuery.value.trim().toLowerCase()
  return courseStudents.value.filter((st) => {
    if (q && !st.fullName.toLowerCase().includes(q) && !st.nim.toLowerCase().includes(q)) {
      return false
    }
    if (statusFilter.value !== 'all' && (records[st.id] ?? 'present') !== statusFilter.value) {
      return false
    }
    return true
  })
})

const waPreview = computed(() =>
  formatWhatsAppReport({
    course: currentCourse.value
      ? {
          name: currentCourse.value.name,
          code: currentCourse.value.code,
          className: selectedClass.value?.code,
          lecturer: currentCourse.value.lecturerName,
          timeSlot: currentCourse.value.timeSlot,
        }
      : null,
    date: selectedDate.value,
    meetingNo: meetingNo.value,
    customHeaderNote: waCustomNote.value,
    students: courseStudents.value.map((s) => ({
      id: s.id,
      nim: s.nim,
      fullName: s.fullName,
      isGuest: s.isGuest,
    })),
    records: currentSession.value?.records ?? {},
    mode: waMode.value,
    includeNim: waIncludeNim.value,
  }),
)

function setStatus(studentId: string, status: AttendanceStatus): void {
  if (!currentSession.value) return
  updateSessionRecord(currentSession.value.id, studentId, status)
}

function handleMarkAllPresent(): void {
  if (!currentSession.value) return
  markAllPresent(
    currentSession.value.id,
    courseStudents.value.map((s) => s.id),
  )
}

async function copyReport(): Promise<void> {
  try {
    await navigator.clipboard.writeText(waPreview.value)
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 2000)
  } catch {
    copied.value = false
  }
}

let cleanupListeners: (() => void) | null = null

onMounted(async () => {
  await fetchContext()
  cleanupListeners = attachConnectivityListeners()
  await fetchRemoteData()
  if (!selectedCourseId.value && courses.value.length > 0) {
    selectedCourseId.value = courses.value[0]!.id
  }
})

watch(selectedClassId, async () => {
  await fetchRemoteData()
  selectedCourseId.value = courses.value[0]?.id ?? ''
})

onBeforeUnmount(() => {
  cleanupListeners?.()
})

const courseOptions = computed(() =>
  courses.value.map((c) => ({ label: c.name, value: c.id })),
)

const statusButtons: Array<{ value: AttendanceStatus; label: string; color: 'success' | 'info' | 'warning' | 'error' }> = [
  { value: 'present', label: 'H', color: 'success' },
  { value: 'permit', label: 'I', color: 'info' },
  { value: 'sick', label: 'S', color: 'warning' },
  { value: 'absent', label: 'A', color: 'error' },
]
</script>

<template>
  <div class="space-y-4 pb-8">
    <UCard>
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="space-y-1">
          <div class="flex items-center gap-2 flex-wrap">
            <h1 class="text-xl font-bold tracking-tight">m-hadir Presensi</h1>
            <UBadge :color="isOnline ? 'success' : 'warning'" variant="subtle" size="xs">
              {{ isOnline ? 'Online' : 'Offline' }}
            </UBadge>
            <UBadge v-if="pendingCount > 0" color="warning" variant="soft" size="xs">
              {{ pendingCount }} pending sync
            </UBadge>
          </div>
          <p class="text-xs text-slate-600 dark:text-slate-400">
            Kelas {{ selectedClass?.code ?? '-' }} · Tersimpan otomatis secara offline-first.
          </p>
        </div>

        <div class="flex flex-wrap gap-2">
          <UButton
            size="xs"
            color="neutral"
            variant="outline"
            icon="i-lucide-refresh-cw"
            :loading="isSyncing"
            :disabled="pendingCount === 0"
            @click="syncPendingSessions"
          >
            Sinkronkan
          </UButton>
          <UButton
            size="xs"
            color="success"
            variant="soft"
            icon="i-lucide-message-square"
            @click="waModalOpen = true"
          >
            Ekspor WA
          </UButton>
          <UButton to="/pengurus" size="xs" color="neutral" variant="ghost" icon="i-lucide-arrow-left">
            Zona Pengurus
          </UButton>
        </div>
      </div>
    </UCard>

    <UAlert v-if="syncError" color="error" variant="subtle" :description="syncError" />

    <UCard>
      <div class="grid grid-cols-1 sm:grid-cols-12 gap-3">
        <UFormField label="Mata Kuliah" class="sm:col-span-6">
          <USelect v-model="selectedCourseId" :items="courseOptions" placeholder="Pilih mata kuliah" class="w-full" />
        </UFormField>
        <UFormField label="Tanggal" class="sm:col-span-4">
          <UInput v-model="selectedDate" type="date" class="w-full" />
        </UFormField>
        <UFormField label="Pertemuan" class="sm:col-span-2">
          <UInput v-model.number="meetingNo" type="number" min="1" max="25" class="w-full" />
        </UFormField>
      </div>
    </UCard>

    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap gap-1.5 text-xs">
        <UBadge color="neutral" variant="subtle">Total: {{ stats.total }}</UBadge>
        <UBadge color="success" variant="subtle">Hadir: {{ stats.present }}</UBadge>
        <UBadge color="info" variant="subtle">Izin: {{ stats.permit }}</UBadge>
        <UBadge color="warning" variant="subtle">Sakit: {{ stats.sick }}</UBadge>
        <UBadge color="error" variant="subtle">Alpa: {{ stats.absent }}</UBadge>
      </div>

      <UButton size="xs" color="primary" variant="soft" @click="handleMarkAllPresent">
        Hadirkan Semua
      </UButton>
    </div>

    <div class="flex flex-col sm:flex-row gap-2">
      <UInput
        v-model="searchQuery"
        icon="i-lucide-search"
        placeholder="Cari nama atau NIM..."
        size="sm"
        class="flex-1"
      />
      <div class="flex flex-wrap gap-1">
        <UButton
          v-for="opt in ([
            { value: 'all', label: 'Semua' },
            { value: 'present', label: 'Hadir' },
            { value: 'permit', label: 'Izin' },
            { value: 'sick', label: 'Sakit' },
            { value: 'absent', label: 'Alpa' },
          ] as const)"
          :key="opt.value"
          size="xs"
          :color="statusFilter === opt.value ? 'primary' : 'neutral'"
          :variant="statusFilter === opt.value ? 'soft' : 'ghost'"
          @click="statusFilter = opt.value"
        >
          {{ opt.label }}
        </UButton>
      </div>
    </div>

    <UCard v-if="visibleStudents.length === 0" class="text-center py-6">
      <p class="text-sm text-slate-600 dark:text-slate-400">
        Tidak ada mahasiswa pada daftar ini.
      </p>
    </UCard>

    <UCard v-else>
      <div class="divide-y divide-slate-200 dark:divide-slate-800">
        <div
          v-for="st in visibleStudents"
          :key="st.id"
          class="py-2.5 flex items-center justify-between gap-2"
        >
          <div class="min-w-0">
            <div class="flex items-center gap-1.5">
              <span class="text-xs sm:text-sm font-medium truncate">{{ st.fullName }}</span>
              <UBadge v-if="st.isGuest" color="warning" variant="outline" size="xs">Revisi</UBadge>
            </div>
            <div class="flex items-center gap-2 text-[11px] text-slate-500 font-mono">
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

          <div class="flex items-center gap-1 shrink-0">
            <UButton
              v-for="btn in statusButtons"
              :key="btn.value"
              size="xs"
              :color="(currentSession?.records[st.id] ?? 'present') === btn.value ? btn.color : 'neutral'"
              :variant="(currentSession?.records[st.id] ?? 'present') === btn.value ? 'solid' : 'outline'"
              :aria-label="`Tandai ${st.fullName} sebagai ${btn.label}`"
              @click="setStatus(st.id, btn.value)"
            >
              {{ btn.label }}
            </UButton>
          </div>
        </div>
      </div>
    </UCard>

    <UModal v-model:open="waModalOpen" title="Ekspor Laporan WhatsApp">
      <template #body>
        <div class="space-y-3">
          <div class="flex flex-wrap gap-1.5">
            <UButton
              v-for="m in ([
                { value: 'absent_only', label: 'Tidak Masuk Saja' },
                { value: 'present_only', label: 'Hadir Saja' },
                { value: 'all', label: 'Rekap Lengkap' },
              ] as const)"
              :key="m.value"
              size="xs"
              :color="waMode === m.value ? 'primary' : 'neutral'"
              :variant="waMode === m.value ? 'soft' : 'ghost'"
              @click="waMode = m.value"
            >
              {{ m.label }}
            </UButton>
          </div>

          <UCheckbox v-model="waIncludeNim" label="Sertakan NIM mahasiswa" />

          <UFormField label="Catatan Tambahan (Opsional)">
            <UInput v-model="waCustomNote" placeholder="Contoh: Praktikum Lab B" class="w-full" size="sm" />
          </UFormField>

          <UTextarea :model-value="waPreview" :rows="10" readonly class="w-full font-mono text-xs" />

          <div class="flex justify-end gap-2">
            <UButton color="neutral" variant="ghost" size="sm" @click="waModalOpen = false">
              Tutup
            </UButton>
            <UButton color="primary" size="sm" icon="i-lucide-copy" @click="copyReport">
              {{ copied ? 'Tersalin!' : 'Salin Pesan' }}
            </UButton>
          </div>
        </div>
      </template>
    </UModal>
  </div>
</template>
