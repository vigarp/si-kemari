<script setup lang="ts">
import type { ScheduleItem } from '#shared/types/domain'
import { buildLmsUrl, buildPresensiUrl } from '#shared/utils/week'
import { formatIndonesianDate } from '#shared/utils/whatsapp-formatter'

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
const { lastVisited, hydrate, markVisited, clearVisited, isButtonLastVisited, isCourseLastVisited } = useLastVisited()

const daringDateRange = computed(() => {
  const start = currentWeek.value?.daringStartDate
  const end = currentWeek.value?.daringEndDate
  if (!start || !end) return ''
  return `${formatIndonesianDate(start)} – ${formatIndonesianDate(end)}`
})

const scheduleColumns = computed(() => {
  const items = currentWeek.value?.items ?? []
  const daringItems = items.filter((item) => item.mode === 'daring')
  const luringItems = items.filter((item) => item.mode === 'luring')

  return [
    {
      key: 'daring' as const,
      title: 'MENTARI (ONLINE)',
      subtitle: daringDateRange.value,
      icon: 'i-lucide-sun',
      iconClass: 'text-amber-500',
      badgeColor: 'warning' as const,
      countLabel: `${daringItems.length} Matkul`,
      emptyText: 'Tidak ada perkuliahan daring pada pekan ini.',
      items: daringItems,
    },
    {
      key: 'luring' as const,
      title: 'TATAP MUKA DI KELAS',
      subtitle: currentWeek.value?.luringDate ?? '',
      icon: 'i-lucide-graduation-cap',
      iconClass: 'text-blue-500',
      badgeColor: 'info' as const,
      countLabel: `${luringItems.length} Sesi`,
      emptyText: 'Tidak ada jadwal tatap muka pada pekan ini.',
      items: luringItems,
    },
  ]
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

function handleDocumentClick(event: MouseEvent): void {
  if (!lastVisited.value) return
  if (event.target instanceof Element && event.target.closest('[data-visit-trigger]')) return
  clearVisited()
}

onMounted(() => {
  hydrate()
  document.addEventListener('click', handleDocumentClick)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleDocumentClick)
})
</script>

<template>
  <section id="jadwal" class="space-y-4 scroll-mt-20">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h2 class="text-lg font-bold tracking-tight">Jadwal Perkuliahan</h2>
        <p v-if="currentWeek" class="text-xs text-slate-600 dark:text-slate-400">
          {{ currentWeek.label }}
          <span v-if="daringDateRange"> · {{ daringDateRange }}</span>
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

    <div v-if="weeks.length > 0" class="overflow-x-auto pb-1">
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

    <div v-if="loading" class="grid grid-cols-1 lg:grid-cols-2 gap-3">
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

    <div
      v-else
      class="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 overflow-hidden"
    >
      <div class="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
        <div
          v-for="col in scheduleColumns"
          :key="col.key"
          class="p-4 sm:p-5 space-y-4"
        >
          <div class="flex items-start justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div class="space-y-0.5 min-w-0">
              <div class="flex items-center gap-1.5">
                <UIcon :name="col.icon" :class="['w-4 h-4 shrink-0', col.iconClass]" />
                <h3 class="text-xs font-bold tracking-wider uppercase text-slate-700 dark:text-slate-200">
                  {{ col.title }}
                </h3>
              </div>
              <p v-if="col.subtitle" class="text-xs text-slate-500 dark:text-slate-400">
                {{ col.subtitle }}
              </p>
            </div>

            <UBadge :color="col.badgeColor" variant="subtle" size="sm" class="shrink-0 rounded-full">
              {{ col.countLabel }}
            </UBadge>
          </div>

          <p
            v-if="col.items.length === 0"
            class="text-xs text-slate-500 dark:text-slate-400 py-6 text-center rounded-lg border border-dashed border-slate-200 dark:border-slate-800"
          >
            {{ col.emptyText }}
          </p>

          <div v-else class="space-y-3">
            <article
              v-for="item in col.items"
              :key="item.id"
              :class="[
                'rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3.5 transition-shadow space-y-2.5',
                currentWeek && isCourseLastVisited(item.courseId, currentWeek.weekCode)
                  ? 'ring-2 ring-primary-500/60'
                  : '',
              ]"
            >
              <div class="flex items-start justify-between gap-2">
                <div class="flex flex-wrap items-center gap-1.5">
                  <UBadge
                    v-if="item.meetings.length"
                    :color="col.badgeColor"
                    variant="soft"
                    size="sm"
                    class="font-semibold"
                  >
                    Pertemuan {{ item.meetings.join(', ') }}
                  </UBadge>
                  <UBadge v-if="item.sks" color="neutral" variant="outline" size="xs">
                    {{ item.sks }} SKS
                  </UBadge>
                  <UBadge
                    v-if="col.key === 'luring' && item.room"
                    color="neutral"
                    variant="subtle"
                    size="sm"
                    icon="i-lucide-map-pin"
                  >
                    {{ item.room }}
                  </UBadge>
                </div>
                <span v-if="item.courseCode" class="text-[11px] font-mono text-slate-500">
                  {{ item.courseCode }}
                </span>
              </div>

              <h4 class="font-semibold text-sm leading-snug text-slate-900 dark:text-slate-100">
                {{ item.courseName ?? 'Mata Kuliah' }}
              </h4>

              <div class="space-y-0.5 text-xs text-slate-600 dark:text-slate-400">
                <p v-if="item.lecturerName" class="flex items-center gap-1.5">
                  <UIcon name="i-lucide-user" class="w-3.5 h-3.5 shrink-0 opacity-70" />
                  <span>{{ item.lecturerName }}</span>
                </p>
                <p v-if="item.timeSlot" class="flex items-center gap-1.5 tabular-nums">
                  <UIcon name="i-lucide-clock" class="w-3.5 h-3.5 shrink-0 opacity-70" />
                  <span>{{ item.timeSlot }} WIB</span>
                </p>
              </div>

              <div class="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-800">
                <UButton
                  :to="getLmsLink(item)"
                  target="_blank"
                  rel="noopener noreferrer"
                  size="xs"
                  color="warning"
                  variant="soft"
                  icon="i-lucide-external-link"
                  data-visit-trigger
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
                  data-visit-trigger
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
            </article>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
