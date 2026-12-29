<script setup lang="ts">
const { selectedClass, selectedSemester } = useAcademicContext()
const { courses, totalSks, activeWeek, activeWeekInfo } = usePortalData()

const statusBadgeColor = computed(() =>
  activeWeekInfo.value.status === 'ongoing' ? 'success' : 'warning',
)
const statusLabel = computed(() =>
  activeWeekInfo.value.status === 'ongoing' ? 'Ongoing' : 'Upcoming',
)
</script>

<template>
  <section class="space-y-4">
    <UCard>
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div class="space-y-2">
          <div class="flex flex-wrap items-center gap-2">
            <UBadge color="primary" variant="subtle">
              {{ selectedClass?.code ?? 'SI-KEMARI' }}
            </UBadge>
            <UBadge v-if="selectedSemester" color="neutral" variant="subtle">
              {{ selectedSemester.name }}
            </UBadge>
            <UBadge v-if="activeWeek" :color="statusBadgeColor" variant="soft">
              {{ activeWeek.label }} · {{ statusLabel }}
            </UBadge>
          </div>

          <h1 class="text-2xl sm:text-3xl font-bold tracking-tight">
            Portal Akademik {{ selectedClass?.name ?? 'SI-KEMARI' }}
          </h1>
          <p class="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Jadwal perkuliahan daring &amp; tatap muka, agenda tugas terpadu, kalender akademik, serta pemantauan forum LMS Mentari.
          </p>
        </div>

        <div class="flex items-center gap-4 shrink-0">
          <div class="text-center px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800/80">
            <div class="text-lg font-bold tabular-nums">{{ courses.length }}</div>
            <div class="text-[11px] text-slate-600 dark:text-slate-400">Matkul</div>
          </div>
          <div class="text-center px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800/80">
            <div class="text-lg font-bold tabular-nums">{{ totalSks }}</div>
            <div class="text-[11px] text-slate-600 dark:text-slate-400">SKS</div>
          </div>
        </div>
      </div>

      <div class="flex flex-wrap gap-2 mt-4 pt-4 border-t border-slate-200 dark:border-slate-800">
        <UButton to="#jadwal" size="sm" color="primary" variant="soft" icon="i-lucide-calendar-days">
          Jadwal Kuliah
        </UButton>
        <UButton to="#agenda" size="sm" color="neutral" variant="soft" icon="i-lucide-list-todo">
          Agenda Tugas
        </UButton>
        <UButton to="#kalender" size="sm" color="neutral" variant="soft" icon="i-lucide-calendar">
          Kalender Akademik
        </UButton>
        <UButton to="/telemetri" size="sm" color="neutral" variant="outline" icon="i-lucide-radar">
          Telemetri Mentari
        </UButton>
      </div>
    </UCard>
  </section>
</template>
