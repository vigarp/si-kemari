<script setup lang="ts">
import { stripHtmlToPlainText } from '#shared/utils/html-text'
import { formatTimeAgo } from '#shared/utils/time-ago'

useHead({
  title: 'Telemetri Mentari — SI-KEMARI',
})

const { isAuthenticated } = useAuth()
const {
  userNim,
  userName,
  hasToken,
  courses,
  selectedCourseKode,
  selectedPertemuanNum,
  availableMeetingCount,
  courseDetail,
  moduleStatuses,
  personalStats,
  classStats,
  loading,
  scanning,
  scanningForum,
  error,
  statusMessage,
  isFromCache,
  hydrateToken,
  saveToken,
  clearLocalToken,
  loadCourses,
  loadCourseDetail,
  scanForumDetails,
} = useTelemetri()

const tokenModalOpen = ref(false)
const tokenInput = ref('')
const syncToAccount = ref(true)
const tokenFeedback = ref('')
const studentSearch = ref('')
const statusFilter = ref<'all' | 'eligible' | 'partial' | 'none'>('all')

const courseOptions = computed(() =>
  courses.value.map((c) => ({
    label: c.coursename ?? c.nama_mata_kuliah ?? c.kode_course,
    value: c.kode_course,
  })),
)

const meetingOptions = computed(() =>
  Array.from({ length: availableMeetingCount.value }, (_, i) => ({
    label: `Pertemuan ${i + 1}`,
    value: i + 1,
  })),
)

const filteredStudents = computed(() => {
  const q = studentSearch.value.trim().toLowerCase()
  return classStats.value.students.filter((s) => {
    if (statusFilter.value !== 'all' && s.status !== statusFilter.value) return false
    if (!q) return true
    return s.nama.toLowerCase().includes(q) || s.nim.toLowerCase().includes(q)
  })
})

async function handleSaveToken(): Promise<void> {
  tokenFeedback.value = ''
  const result = await saveToken(tokenInput.value, syncToAccount.value)
  if (!result.ok) {
    tokenFeedback.value = result.message ?? 'Token tidak valid.'
    return
  }
  tokenInput.value = ''
  tokenModalOpen.value = false
  await loadCourses()
}

function handleClearToken(): void {
  clearLocalToken()
  tokenModalOpen.value = false
}

onMounted(async () => {
  await hydrateToken()
  if (hasToken.value) {
    await loadCourses()
  }
})
</script>

<template>
  <div class="space-y-5 pb-8">
    <UCard>
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="space-y-1">
          <div class="flex items-center gap-2 flex-wrap">
            <h1 class="text-xl font-bold tracking-tight">Telemetri Mentari</h1>
            <UBadge v-if="hasToken && userNim" color="primary" variant="subtle" size="xs">
              {{ userNim }}{{ userName ? ` · ${userName}` : '' }}
            </UBadge>
            <UBadge v-if="isFromCache" color="neutral" variant="outline" size="xs">
              Cache
            </UBadge>
          </div>
          <p class="text-xs text-slate-600 dark:text-slate-400">
            Pantau status modul, syarat keaktifan forum (&ge; 2 balasan), dan umpan balik dosen secara aman.
          </p>
        </div>

        <UButton
          icon="i-lucide-key-round"
          size="sm"
          :color="hasToken ? 'neutral' : 'primary'"
          :variant="hasToken ? 'outline' : 'solid'"
          @click="tokenModalOpen = true"
        >
          {{ hasToken ? 'Atur Token' : 'Masukkan Token' }}
        </UButton>
      </div>
    </UCard>

    <UAlert
      v-if="error"
      color="error"
      variant="subtle"
      icon="i-lucide-alert-circle"
      :description="error"
    />

    <UCard v-if="!hasToken" class="text-center py-10">
      <div class="space-y-2 max-w-md mx-auto">
        <h2 class="text-sm font-semibold">Hubungkan Token Sesi Mentari Anda</h2>
        <p class="text-xs text-slate-600 dark:text-slate-400">
          Tempel token JWT atau isi <code>localStorage.getItem("access")</code> dari LMS Mentari untuk mulai memindai.
        </p>
        <UButton color="primary" size="sm" icon="i-lucide-key-round" class="mt-2" @click="tokenModalOpen = true">
          Atur Token Mentari
        </UButton>
      </div>
    </UCard>

    <template v-else>
      <UCard>
        <div class="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <UFormField label="Mata Kuliah" class="sm:col-span-6">
            <USelect
              v-model="selectedCourseKode"
              :items="courseOptions"
              :loading="loading"
              placeholder="Pilih mata kuliah"
              class="w-full"
            />
          </UFormField>

          <UFormField label="Pertemuan" class="sm:col-span-2">
            <USelect
              v-model="selectedPertemuanNum"
              :items="meetingOptions"
              class="w-full"
            />
          </UFormField>

          <div class="sm:col-span-4 flex flex-wrap gap-2">
            <UButton
              size="sm"
              color="neutral"
              variant="soft"
              icon="i-lucide-layers"
              :loading="scanning"
              @click="loadCourseDetail(false)"
            >
              Muat Modul
            </UButton>
            <UButton
              size="sm"
              color="primary"
              icon="i-lucide-radar"
              :loading="scanningForum"
              @click="scanForumDetails(false)"
            >
              Pindai Forum
            </UButton>
            <UButton
              size="sm"
              color="neutral"
              variant="ghost"
              icon="i-lucide-refresh-cw"
              aria-label="Muat ulang tanpa cache"
              :loading="scanning || scanningForum"
              @click="scanForumDetails(true)"
            />
          </div>
        </div>
        <p v-if="statusMessage" class="text-xs text-slate-600 dark:text-slate-400 mt-3">
          {{ statusMessage }}
        </p>
      </UCard>

      <div v-if="courseDetail" class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <UCard
          v-for="mod in [
            { label: 'Pre-Test', item: moduleStatuses.preTest },
            { label: 'Forum Diskusi', item: moduleStatuses.forum },
            { label: 'Post-Test', item: moduleStatuses.postTest },
            { label: 'Kuesioner', item: moduleStatuses.kuesioner },
          ]"
          :key="mod.label"
        >
          <div class="space-y-1">
            <div class="text-xs font-medium text-slate-600 dark:text-slate-400">{{ mod.label }}</div>
            <UBadge
              :color="mod.item?.id && !mod.item.warningAlert ? 'success' : 'warning'"
              variant="subtle"
              size="xs"
            >
              {{ mod.item?.id && !mod.item.warningAlert ? 'Terbuka' : 'Terkunci' }}
            </UBadge>
          </div>
        </UCard>
      </div>

      <UCard v-if="courseDetail">
        <template #header>
          <div class="flex items-center justify-between gap-2">
            <h2 class="text-sm font-bold">Status Partisipasi Pribadi</h2>
            <UBadge :color="personalStats.isEligible ? 'success' : 'warning'" variant="subtle">
              {{ personalStats.isEligible ? 'Memenuhi Syarat (>=2x)' : `${personalStats.myReplyCount}/2 Balasan` }}
            </UBadge>
          </div>
        </template>

        <div class="space-y-3 text-xs">
          <div v-if="Object.keys(personalStats.topicBreakdown).length > 0" class="flex flex-wrap gap-2">
            <UBadge
              v-for="(count, title) in personalStats.topicBreakdown"
              :key="title"
              color="neutral"
              variant="soft"
            >
              {{ title }}: {{ count }}x
            </UBadge>
          </div>
          <p v-else class="text-slate-600 dark:text-slate-400">
            Belum ada balasan forum tercatat untuk NIM {{ personalStats.nim || '-' }} pada pertemuan ini.
          </p>

          <div v-if="personalStats.lecturerReplies.length > 0" class="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div class="font-semibold text-primary-600 dark:text-primary-400">Balasan Dosen</div>
            <div
              v-for="reply in personalStats.lecturerReplies"
              :key="reply.id"
              class="p-3 rounded-lg bg-slate-100 dark:bg-slate-800/80 space-y-1"
            >
              <div class="flex items-center justify-between gap-2 font-semibold">
                <span>{{ reply.author }}</span>
                <span v-if="reply.createdAt" class="text-[11px] font-normal text-slate-500">
                  {{ formatTimeAgo(reply.createdAt) }}
                </span>
              </div>
              <p class="whitespace-pre-line text-slate-700 dark:text-slate-300">
                {{ stripHtmlToPlainText(reply.konten) }}
              </p>
            </div>
          </div>
        </div>
      </UCard>

      <UCard v-if="courseDetail && classStats.totalStudents > 0">
        <template #header>
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 class="text-sm font-bold">
              Keaktifan Kelas ({{ classStats.eligibleCount }}/{{ classStats.totalStudents }} · {{ classStats.percentage }}%)
            </h2>
            <div class="flex flex-wrap gap-1.5">
              <UBadge color="success" variant="subtle" size="xs">Eligible: {{ classStats.eligibleCount }}</UBadge>
              <UBadge color="warning" variant="subtle" size="xs">1x: {{ classStats.partialCount }}</UBadge>
              <UBadge color="error" variant="subtle" size="xs">Belum: {{ classStats.noneCount }}</UBadge>
            </div>
          </div>
        </template>

        <div class="space-y-3">
          <div class="flex flex-col sm:flex-row gap-2">
            <UInput
              v-model="studentSearch"
              icon="i-lucide-search"
              placeholder="Cari NIM atau nama mahasiswa..."
              class="flex-1"
              size="sm"
            />
            <div class="flex gap-1">
              <UButton
                v-for="opt in ([
                  { value: 'all', label: 'Semua' },
                  { value: 'eligible', label: 'Eligible' },
                  { value: 'partial', label: '1x' },
                  { value: 'none', label: 'Belum' },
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

          <div class="divide-y divide-slate-200 dark:divide-slate-800 max-h-96 overflow-y-auto">
            <div
              v-for="st in filteredStudents"
              :key="st.nim"
              class="py-2 flex items-center justify-between gap-2 text-xs"
            >
              <div class="min-w-0">
                <div class="font-medium truncate">{{ st.nama }}</div>
                <div class="font-mono text-[11px] text-slate-500">{{ st.nim }}</div>
              </div>
              <UBadge
                :color="st.status === 'eligible' ? 'success' : st.status === 'partial' ? 'warning' : 'error'"
                variant="subtle"
                size="xs"
              >
                {{ st.totalReplies }}x
              </UBadge>
            </div>
          </div>
        </div>
      </UCard>
    </template>

    <UModal v-model:open="tokenModalOpen" title="Pengaturan Token Mentari">
      <template #body>
        <form class="space-y-4" @submit.prevent="handleSaveToken">
          <UAlert
            v-if="tokenFeedback"
            color="error"
            variant="subtle"
            :description="tokenFeedback"
          />

          <UFormField
            label="Token JWT / JSON Access Mentari"
            description="Mendukung format raw JWT, Bearer token, atau array JSON localStorage."
          >
            <UTextarea
              v-model="tokenInput"
              :rows="4"
              placeholder='Tempel token Mentari atau [{"role":"MAHASISWA","token":"..."}]'
              class="w-full font-mono text-xs"
            />
          </UFormField>

          <UCheckbox
            v-if="isAuthenticated"
            v-model="syncToAccount"
            label="Simpan terenkripsi (AES-256-GCM) di akun saya"
          />

          <div class="flex items-center justify-between gap-2 pt-2">
            <UButton
              v-if="hasToken"
              type="button"
              color="error"
              variant="ghost"
              size="sm"
              @click="handleClearToken"
            >
              Hapus Token Lokal
            </UButton>
            <div class="flex gap-2 ml-auto">
              <UButton type="button" color="neutral" variant="ghost" size="sm" @click="tokenModalOpen = false">
                Batal
              </UButton>
              <UButton type="submit" color="primary" size="sm">
                Simpan Token
              </UButton>
            </div>
          </div>
        </form>
      </template>
    </UModal>
  </div>
</template>
