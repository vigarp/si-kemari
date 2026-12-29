<script setup lang="ts">
import { stripHtmlToPlainText } from '#shared/utils/html-text'
import type { MentariSubSection } from '~/composables/useTelemetri'

useHead({
  title: 'Telemetri Mentari — SI-KEMARI',
})

type ModuleTabKey = 'preTest' | 'forum' | 'postTest' | 'kuesioner'

const { isAuthenticated } = useAuth()
const {
  userNim,
  userName,
  overrideNim,
  activeNim,
  hasToken,
  courses,
  selectedCourseKode,
  selectedPertemuanNum,
  availableMeetingCount,
  courseDetail,
  moduleStatuses,
  forumTopics,
  topicReplies,
  personalStats,
  dailyActivity,
  classStats,
  loading,
  scanning,
  scanningForum,
  error,
  statusMessage,
  isFromCache,
  setOverrideNim,
  hydrateToken,
  saveToken,
  clearLocalToken,
  loadCourses,
  scanForumDetails,
} = useTelemetri()

const tokenModalOpen = ref(false)
const tokenInput = ref('')
const syncToAccount = ref(true)
const tokenFeedback = ref('')
const activeModuleTab = ref<ModuleTabKey>('forum')
const selectedTopicId = ref<string | number | null>(null)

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

const mentariCourseUrl = computed(() => {
  if (!selectedCourseKode.value) return 'https://mentari.unpam.ac.id/u-courses'
  return `https://mentari.unpam.ac.id/u-courses/${selectedCourseKode.value}?accord_pertemuan=PERTEMUAN_${selectedPertemuanNum.value}`
})

function getModuleMeta(item: MentariSubSection | null): {
  label: string
  color: 'success' | 'info' | 'warning'
} {
  if (!item?.id || item.warningAlert) {
    return { label: 'Terkunci', color: 'warning' }
  }
  const done =
    item.completion === true ||
    item.is_completed === true ||
    item.status?.toLowerCase() === 'completed' ||
    item.status?.toLowerCase() === 'done'
  if (done) return { label: 'Selesai', color: 'success' }
  return { label: 'Aktif', color: 'info' }
}

const moduleTabs = computed(() => [
  { key: 'preTest' as const, label: 'Pre-Test', icon: 'i-lucide-help-circle', item: moduleStatuses.value.preTest },
  { key: 'forum' as const, label: 'Forum Diskusi', icon: 'i-lucide-messages-square', item: moduleStatuses.value.forum },
  { key: 'postTest' as const, label: 'Post-Test', icon: 'i-lucide-clipboard-check', item: moduleStatuses.value.postTest },
  { key: 'kuesioner' as const, label: 'Kuesioner', icon: 'i-lucide-file-check', item: moduleStatuses.value.kuesioner },
])

const isForumLocked = computed(() => getModuleMeta(moduleStatuses.value.forum).label === 'Terkunci')

const isMeetingCompletedByStudent = computed(
  () =>
    getModuleMeta(moduleStatuses.value.postTest).label === 'Selesai' &&
    getModuleMeta(moduleStatuses.value.kuesioner).label === 'Selesai',
)

const activeModuleTabData = computed(() =>
  moduleTabs.value.find((tab) => tab.key === activeModuleTab.value) ?? moduleTabs.value[1]!,
)

const topicReplyCounts = computed(() => {
  const counts = new Map<string, number>()
  for (const reply of topicReplies.value) {
    const key = reply._topicId != null ? String(reply._topicId) : reply._topicJudul ?? ''
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return counts
})

const selectedTopic = computed(() => {
  if (forumTopics.value.length === 0) return null
  if (selectedTopicId.value != null) {
    const match = forumTopics.value.find((t) => String(t.id) === String(selectedTopicId.value))
    if (match) return match
  }
  return forumTopics.value[0]!
})

const selectedTopicReplyCount = computed(() => {
  if (!selectedTopic.value) return 0
  return topicReplyCounts.value.get(String(selectedTopic.value.id)) ?? 0
})

const selectedTopicUrl = computed(() => {
  const forumId = moduleStatuses.value.forum?.id
  const topicId = selectedTopic.value?.id
  if (!selectedCourseKode.value || !forumId || !topicId) return mentariCourseUrl.value
  const safeKode = encodeURIComponent(selectedCourseKode.value)
  const safeForum = encodeURIComponent(String(forumId))
  const safeTopic = encodeURIComponent(String(topicId))
  return `https://mentari.unpam.ac.id/u-courses/${safeKode}/forum/${safeForum}/topics/${safeTopic}`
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
  if (selectedCourseKode.value) {
    await scanForumDetails(false)
  }
}

function handleClearToken(): void {
  clearLocalToken()
  tokenModalOpen.value = false
}

watch(forumTopics, (topics) => {
  selectedTopicId.value = topics[0]?.id ?? null
})

watch([selectedCourseKode, selectedPertemuanNum], ([kode]) => {
  if (hasToken.value && kode) {
    void scanForumDetails(false)
  }
})

onMounted(async () => {
  await hydrateToken()
  if (hasToken.value) {
    await loadCourses()
    if (selectedCourseKode.value) {
      await scanForumDetails(false)
    }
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
            <UBadge v-if="hasToken && userNim" color="primary" variant="subtle" size="md" class="font-semibold">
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
              color="primary"
              icon="i-lucide-refresh-cw"
              :loading="scanning || scanningForum"
              @click="scanForumDetails(true)"
            >
              Pindai Ulang
            </UButton>
            <UButton
              :to="mentariCourseUrl"
              target="_blank"
              rel="noopener noreferrer"
              size="sm"
              color="warning"
              variant="soft"
              icon="i-lucide-external-link"
            >
              Buka di Mentari
            </UButton>
          </div>
        </div>
        <p v-if="statusMessage" class="text-xs text-slate-600 dark:text-slate-400 mt-3">
          {{ statusMessage }}
        </p>
      </UCard>

      <div v-if="scanning && !courseDetail" class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <USkeleton v-for="n in 4" :key="n" class="h-16 rounded-lg" />
      </div>

      <template v-else-if="courseDetail">
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <button
            v-for="tab in moduleTabs"
            :key="tab.key"
            type="button"
            class="rounded-xl border px-3.5 py-3 text-left transition-colors flex items-center justify-between gap-2 cursor-pointer"
            :class="
              activeModuleTab === tab.key
                ? 'border-blue-500/70 bg-blue-50/70 dark:bg-blue-950/30 ring-1 ring-blue-500/30'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:border-slate-300 dark:hover:border-slate-700'
            "
            @click="activeModuleTab = tab.key"
          >
            <div class="flex items-center gap-2 min-w-0">
              <UIcon :name="tab.icon" class="w-4 h-4 shrink-0 text-slate-500 dark:text-slate-400" />
              <span class="text-xs sm:text-sm font-semibold truncate">{{ tab.label }}</span>
            </div>
            <UBadge :color="getModuleMeta(tab.item).color" variant="subtle" size="xs" class="shrink-0">
              {{ getModuleMeta(tab.item).label }}
            </UBadge>
          </button>
        </div>

        <UCard v-if="activeModuleTab !== 'forum'">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="space-y-1">
              <div class="flex items-center gap-2">
                <h2 class="text-sm font-bold">
                  {{ activeModuleTabData.item?.judul || activeModuleTabData.label }}
                </h2>
                <UBadge
                  :color="getModuleMeta(activeModuleTabData.item).color"
                  variant="subtle"
                  size="xs"
                >
                  {{ getModuleMeta(activeModuleTabData.item).label }}
                </UBadge>
              </div>
              <p class="text-xs text-slate-600 dark:text-slate-400">
                {{
                  activeModuleTabData.item?.warningAlert
                    || (getModuleMeta(activeModuleTabData.item).label === 'Selesai'
                      ? 'Anda telah menyelesaikan tahapan ini.'
                      : getModuleMeta(activeModuleTabData.item).label === 'Aktif'
                        ? 'Tahapan ini terbuka dan dapat dikerjakan melalui LMS Mentari.'
                        : 'Tahapan ini belum dibuka oleh dosen.')
                }}
              </p>
            </div>
            <UButton
              :to="mentariCourseUrl"
              target="_blank"
              rel="noopener noreferrer"
              size="xs"
              color="warning"
              variant="soft"
              icon="i-lucide-external-link"
              class="shrink-0"
            >
              Buka di Mentari
            </UButton>
          </div>
        </UCard>

        <template v-else>
          <UCard>
            <template #header>
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <UIcon name="i-lucide-messages-square" class="w-4 h-4 text-emerald-500" />
                  <h2 class="text-sm font-bold">
                    Forum Diskusi Pertemuan {{ selectedPertemuanNum }}
                  </h2>
                  <UBadge
                    :color="getModuleMeta(moduleStatuses.forum).color"
                    variant="subtle"
                    size="xs"
                  >
                    {{ getModuleMeta(moduleStatuses.forum).label }}
                  </UBadge>
                </div>
                <UButton
                  :to="selectedTopicUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  size="xs"
                  color="neutral"
                  variant="outline"
                  icon="i-lucide-external-link"
                >
                  Buka Topik di LMS
                </UButton>
              </div>
            </template>

            <div v-if="scanningForum" class="space-y-2 py-2">
              <USkeleton class="h-8 w-56 rounded-lg" />
              <USkeleton class="h-20 w-full rounded-lg" />
            </div>

            <div v-else-if="forumTopics.length === 0" class="text-xs text-slate-500 py-2">
              <span v-if="isForumLocked && isMeetingCompletedByStudent">
                Forum diskusi telah dikunci oleh dosen. Pertemuan ini sudah tuntas (Post-Test &amp; Kuesioner Selesai).
              </span>
              <span v-else>
                {{ moduleStatuses.forum?.warningAlert || 'Belum ada topik diskusi pada pertemuan ini.' }}
              </span>
            </div>

            <div v-else class="space-y-3">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Topik Diskusi ({{ forumTopics.length }}):
                </span>
                <UButton
                  v-for="topic in forumTopics"
                  :key="topic.id"
                  size="xs"
                  :color="selectedTopic?.id === topic.id ? 'info' : 'neutral'"
                  :variant="selectedTopic?.id === topic.id ? 'soft' : 'outline'"
                  @click="selectedTopicId = topic.id"
                >
                  {{ topic.judul || 'Diskusi' }}
                  <span class="ml-1 opacity-75">
                    {{ topicReplyCounts.get(String(topic.id)) ?? 0 }} balasan
                  </span>
                </UButton>
              </div>

              <div
                v-if="selectedTopic"
                class="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3.5 space-y-2"
              >
                <div class="flex items-center justify-between gap-2 text-xs">
                  <span class="font-semibold text-blue-600 dark:text-blue-400">
                    Soal / Instruksi: {{ selectedTopic.judul || 'Diskusi' }}
                  </span>
                  <span class="text-slate-500 tabular-nums">{{ selectedTopicReplyCount }} tanggapan</span>
                </div>
                <p class="text-xs sm:text-sm whitespace-pre-line leading-relaxed text-slate-800 dark:text-slate-200">
                  {{
                    stripHtmlToPlainText(selectedTopic.konten ?? selectedTopic.deskripsi ?? '')
                      || 'Instruksi topik tersedia di LMS Mentari.'
                  }}
                </p>
              </div>
            </div>
          </UCard>

          <TelemetriPersonalRadar
            :stats="personalStats"
            :user-name="userName"
            :active-nim="activeNim"
            :override-nim="overrideNim"
            :meeting-completed="isMeetingCompletedByStudent && !overrideNim"
            :forum-locked="isForumLocked"
            @update:override-nim="setOverrideNim"
          />

          <TelemetriActivityChart :activity="dailyActivity" :forum-locked="isForumLocked" />

          <TelemetriClassTable
            v-if="classStats.totalStudents > 0"
            :stats="classStats"
            :forum-locked="isForumLocked"
          />
        </template>
      </template>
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
