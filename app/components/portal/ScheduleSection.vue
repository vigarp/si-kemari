<script setup lang="ts">
import type { ScheduleItem, ScheduleMode } from '#shared/types/domain'
import { buildLmsUrl, buildPresensiUrl } from '#shared/utils/week'

const { selectedClass, selectedSemester } = useAcademicContext()
const { isAdmin } = useAuth()
const {
  weeks,
  currentWeek,
  selectedWeekIndex,
  activeWeekInfo,
  loading,
  prevWeek,
  nextWeek,
} = usePortalData()
const { hydrate, markVisited, isButtonLastVisited, isCourseLastVisited } = useLastVisited()

const modeFilter = ref<'all' | ScheduleMode>('all')

const filteredItems = computed<ScheduleItem[]>(() => {
  const items = currentWeek.value?.items ?? []
  if (modeFilter.value === 'all') return items
  return items.filter((item) => item.mode === modeFilter.value)
})

const semesterCode = computed(() => selectedSemester.value?.code ?? '20261')
const classCode = computed(() => selectedClass.value?.code ?? '03SIFE003')

function getLmsLink(item: ScheduleItem): string {
  return buildLmsUrl(semesterCode.value, classCode.value, item.courseCode, item.meetings[0])
}

function getPresensiLink(item: ScheduleItem): string {
  return buildPresensiUrl(semesterCode.value, classCode.value, item.courseCode)
}

function onVisit(item: ScheduleItem, type: 'mentari' | 'presensi'): void {
  if (!currentWeek.value) return
  markVisited(item.courseId, type, currentWeek.value.weekCode)
}

onMounted(() => {
  hydrate()
})
</script>

<template>
  <section id="jadwal" class="space-y-4 scroll-mt-20">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h2 class="text-lg font-bold tracking-tight">Jadwal Perkuliahan</h2>
        <p v-if="currentWeek" class="text-xs text-slate-600 dark:text-slate-400">
          {{ currentWeek.label }}
          <span v-if="currentWeek.daringStartDate && currentWeek.daringEndDate">
            · Daring: {{ currentWeek.daringStartDate }} s.d. {{ currentWeek.daringEndDate }}
          </span>
          <span v-if="currentWeek.luringDate">
            · Luring: {{ currentWeek.luringDate }}
          </span>
        </p>
      </div>

      <div v-if="weeks.length > 0" class="flex items-center gap-1.5">
        <UButton
          icon="i-lucide-chevron-left"
          aria-label="Pekan sebelumnya"
          variant="outline"
          color="neutral"
          size="xs"
          :disabled="selectedWeekIndex === 0"
          @click="prevWeek"
        />
        <UButton
          icon="i-lucide-chevron-right"
          aria-label="Pekan berikutnya"
          variant="outline"
          color="neutral"
          size="xs"
          :disabled="selectedWeekIndex >= weeks.length - 1"
          @click="nextWeek"
        />
      </div>
    </div>

    <div v-if="weeks.length > 0" class="space-y-3">
      <div class="overflow-x-auto pb-1">
        <div class="inline-flex items-center gap-1.5 min-w-max">
          <UButton
            v-for="(week, idx) in weeks"
            :key="week.id"
            size="xs"
            :color="idx === selectedWeekIndex ? 'primary' : 'neutral'"
            :variant="idx === selectedWeekIndex ? 'solid' : 'outline'"
            @click="selectedWeekIndex = idx"
          >
            {{ week.weekCode }}
            <span
              v-if="idx === activeWeekInfo.detectedIndex"
              class="ml-1 inline-block w-1.5 h-1.5 rounded-full bg-emerald-400"
              aria-label="Pekan aktif"
            />
          </UButton>
        </div>
      </div>

      <div class="flex items-center gap-1.5">
        <UButton
          v-for="opt in ([
            { value: 'all', label: 'Semua' },
            { value: 'daring', label: 'Daring' },
            { value: 'luring', label: 'Luring' },
          ] as const)"
          :key="opt.value"
          size="xs"
          :color="modeFilter === opt.value ? 'primary' : 'neutral'"
          :variant="modeFilter === opt.value ? 'soft' : 'ghost'"
          @click="modeFilter = opt.value"
        >
          {{ opt.label }}
        </UButton>
      </div>
    </div>

    <div v-if="loading" class="grid grid-cols-1 md:grid-cols-2 gap-3">
      <USkeleton v-for="n in 4" :key="n" class="h-36 rounded-lg" />
    </div>

    <UCard v-else-if="weeks.length === 0" class="text-center py-8">
      <div class="space-y-2">
        <p class="text-sm font-semibold">Belum ada jadwal pada kelas ini</p>
        <p class="text-xs text-slate-600 dark:text-slate-400">
          Pengurus kelas dapat mengimpor atau menambahkan jadwal pekan melalui Zona Pengurus.
        </p>
        <UButton v-if="isAdmin" to="/pengurus" size="sm" color="primary" class="mt-2">
          Buka Zona Pengurus
        </UButton>
      </div>
    </UCard>

    <UCard v-else-if="filteredItems.length === 0" class="text-center py-6">
      <p class="text-sm text-slate-600 dark:text-slate-400">
        Tidak ada jadwal {{ modeFilter !== 'all' ? modeFilter : '' }} pada pekan ini.
      </p>
    </UCard>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-3">
      <UCard
        v-for="item in filteredItems"
        :key="item.id"
        :class="[
          'transition-shadow',
          currentWeek && isCourseLastVisited(item.courseId, currentWeek.weekCode)
            ? 'ring-2 ring-primary-500/60'
            : '',
        ]"
      >
        <div class="flex flex-col h-full justify-between gap-3">
          <div class="space-y-2">
            <div class="flex items-start justify-between gap-2">
              <div class="flex flex-wrap items-center gap-1.5">
                <UBadge
                  :color="item.mode === 'luring' ? 'info' : 'warning'"
                  variant="subtle"
                  size="xs"
                >
                  {{ item.mode === 'luring' ? 'Tatap Muka' : 'Daring (Mentari)' }}
                </UBadge>
                <UBadge v-if="item.meetings.length" color="neutral" variant="soft" size="xs">
                  Pert. {{ item.meetings.join(', ') }}
                </UBadge>
                <UBadge v-if="item.sks" color="neutral" variant="outline" size="xs">
                  {{ item.sks }} SKS
                </UBadge>
              </div>
              <span v-if="item.courseCode" class="text-[11px] font-mono text-slate-500">
                {{ item.courseCode }}
              </span>
            </div>

            <h3 class="font-semibold text-sm leading-snug">
              {{ item.courseName ?? 'Mata Kuliah' }}
            </h3>

            <div class="space-y-0.5 text-xs text-slate-600 dark:text-slate-400">
              <p v-if="item.lecturerName">{{ item.lecturerName }}</p>
              <p v-if="item.timeSlot" class="tabular-nums">{{ item.timeSlot }} WIB</p>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <UButton
              :to="getLmsLink(item)"
              target="_blank"
              rel="noopener noreferrer"
              size="xs"
              color="warning"
              variant="soft"
              icon="i-lucide-external-link"
              :class="
                currentWeek && isButtonLastVisited(item.courseId, 'mentari', currentWeek.weekCode)
                  ? 'ring-2 ring-amber-500'
                  : ''
              "
              @click="onVisit(item, 'mentari')"
            >
              Mentari
            </UButton>
            <UButton
              :to="getPresensiLink(item)"
              target="_blank"
              rel="noopener noreferrer"
              size="xs"
              color="primary"
              variant="soft"
              icon="i-lucide-check-square"
              :class="
                currentWeek && isButtonLastVisited(item.courseId, 'presensi', currentWeek.weekCode)
                  ? 'ring-2 ring-primary-500'
                  : ''
              "
              @click="onVisit(item, 'presensi')"
            >
              Presensi
            </UButton>
          </div>
        </div>
      </UCard>
    </div>
  </section>
</template>
