<script setup lang="ts">
import type { ClassParticipationStats } from '#shared/utils/telemetri-analytics'

const props = defineProps<{
  stats: ClassParticipationStats
  forumLocked?: boolean
}>()

const isDataUnavailableDueToLock = computed(
  () =>
    Boolean(props.forumLocked) &&
    props.stats.eligibleCount === 0 &&
    props.stats.partialCount === 0,
)

const searchQuery = ref('')
const statusFilter = ref<'all' | 'remind' | 'eligible'>('all')

const filteredStudents = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return props.stats.students.filter((st) => {
    if (statusFilter.value === 'eligible' && st.status !== 'eligible') return false
    if (statusFilter.value === 'remind' && st.status === 'eligible') return false
    if (!q) return true
    return st.nama.toLowerCase().includes(q) || st.nim.toLowerCase().includes(q)
  })
})
</script>

<template>
  <UCard>
    <div v-if="isDataUnavailableDueToLock" class="py-8 text-center space-y-2 max-w-md mx-auto">
      <UIcon name="i-lucide-lock" class="w-6 h-6 mx-auto text-slate-400" />
      <h2 class="text-sm font-bold text-slate-800 dark:text-slate-200">
        Data Keaktifan Kelas Tidak Tersedia
      </h2>
      <p class="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
        Data keaktifan tidak tersedia karena forum diskusi sudah dikunci oleh dosen sehingga balasan tidak dapat dipindai dari LMS Mentari.
      </p>
    </div>

    <div v-else class="space-y-4">
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div class="rounded-lg border border-slate-200 dark:border-slate-800 p-3.5 space-y-1">
          <div class="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Persentase Kelas
          </div>
          <div class="text-2xl font-bold tabular-nums">{{ stats.percentage }}%</div>
          <div class="text-xs text-slate-500 dark:text-slate-400">
            {{ stats.eligibleCount }} dari {{ stats.totalStudents }} mahasiswa
          </div>
        </div>

        <div class="rounded-lg border border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/20 p-3.5 space-y-1">
          <div class="text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
            Lengkap (&ge; 2x)
          </div>
          <div class="text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {{ stats.eligibleCount }}
          </div>
          <div class="text-xs text-slate-600 dark:text-slate-400">Memenuhi syarat presensi</div>
        </div>

        <div class="rounded-lg border border-amber-500/40 bg-amber-50/40 dark:bg-amber-950/20 p-3.5 space-y-1">
          <div class="text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-400">
            Kurang 1x Reply
          </div>
          <div class="text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
            {{ stats.partialCount }}
          </div>
          <div class="text-xs text-slate-600 dark:text-slate-400">Perlu 1 reply lagi</div>
        </div>

        <div class="rounded-lg border border-red-500/40 bg-red-50/40 dark:bg-red-950/20 p-3.5 space-y-1">
          <div class="text-[11px] font-semibold uppercase tracking-wide text-red-700 dark:text-red-400">
            Belum Reply
          </div>
          <div class="text-2xl font-bold tabular-nums text-red-600 dark:text-red-400">
            {{ stats.noneCount }}
          </div>
          <div class="text-xs text-slate-600 dark:text-slate-400">Belum berpartisipasi</div>
        </div>
      </div>

      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-1.5">
          <UButton
            size="xs"
            :color="statusFilter === 'all' ? 'primary' : 'neutral'"
            :variant="statusFilter === 'all' ? 'outline' : 'ghost'"
            @click="statusFilter = 'all'"
          >
            Semua ({{ stats.totalStudents }})
          </UButton>
          <UButton
            size="xs"
            :color="statusFilter === 'remind' ? 'warning' : 'neutral'"
            :variant="statusFilter === 'remind' ? 'soft' : 'outline'"
            @click="statusFilter = 'remind'"
          >
            Perlu Diingatkan
            <UBadge v-if="stats.needsReminderCount > 0" color="warning" variant="solid" size="xs" class="ml-1">
              {{ stats.needsReminderCount }}
            </UBadge>
          </UButton>
          <UButton
            size="xs"
            :color="statusFilter === 'eligible' ? 'success' : 'neutral'"
            :variant="statusFilter === 'eligible' ? 'soft' : 'outline'"
            @click="statusFilter = 'eligible'"
          >
            Lengkap ({{ stats.eligibleCount }})
          </UButton>
        </div>

        <UInput
          v-model="searchQuery"
          icon="i-lucide-search"
          placeholder="Cari nama atau NIM..."
          size="sm"
          class="w-full sm:w-64"
        />
      </div>

      <div class="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
        <table class="w-full text-left border-collapse text-xs">
          <thead>
            <tr class="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
              <th class="px-3 py-2.5 font-semibold w-10">No</th>
              <th class="px-3 py-2.5 font-semibold">Nama Mahasiswa</th>
              <th class="px-3 py-2.5 font-semibold">NIM</th>
              <th class="px-3 py-2.5 font-semibold">Rincian Topik</th>
              <th class="px-3 py-2.5 font-semibold text-center">Total Reply</th>
              <th class="px-3 py-2.5 font-semibold text-right">Status</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200 dark:divide-slate-800">
            <tr v-if="filteredStudents.length === 0">
              <td colspan="6" class="px-3 py-6 text-center text-slate-500">
                Tidak ada mahasiswa yang cocok dengan filter ini.
              </td>
            </tr>
            <tr
              v-for="st in filteredStudents"
              :key="st.nim"
              class="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
            >
              <td class="px-3 py-2.5 text-slate-500 tabular-nums">{{ st.index }}</td>
              <td class="px-3 py-2.5 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                {{ st.nama }}
              </td>
              <td class="px-3 py-2.5 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {{ st.nim }}
              </td>
              <td class="px-3 py-2.5">
                <span v-if="Object.keys(st.topicBreakdown).length === 0" class="text-slate-500">-</span>
                <div v-else class="flex flex-wrap gap-1">
                  <UBadge
                    v-for="(count, title) in st.topicBreakdown"
                    :key="title"
                    color="neutral"
                    variant="soft"
                    size="xs"
                  >
                    {{ title }}: {{ count }}x
                  </UBadge>
                </div>
              </td>
              <td
                class="px-3 py-2.5 text-center font-bold tabular-nums"
                :class="
                  st.status === 'eligible'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : st.status === 'partial'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-red-600 dark:text-red-400'
                "
              >
                {{ st.totalReplies }}x
              </td>
              <td class="px-3 py-2.5 text-right whitespace-nowrap">
                <UBadge
                  :color="st.status === 'eligible' ? 'success' : st.status === 'partial' ? 'warning' : 'error'"
                  variant="subtle"
                  size="xs"
                >
                  {{ st.status === 'eligible' ? 'Aman' : st.status === 'partial' ? 'Kurang 1x' : 'Belum' }}
                </UBadge>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </UCard>
</template>
