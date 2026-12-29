<script setup lang="ts">
import type { DailyReplyActivity } from '#shared/utils/telemetri-analytics'

defineProps<{
  activity: DailyReplyActivity
  forumLocked?: boolean
}>()
</script>

<template>
  <UCard>
    <div class="space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div class="flex items-center gap-1.5">
            <UIcon name="i-lucide-bar-chart-3" class="w-4 h-4 text-primary-500" />
            <h2 class="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
              Aktivitas Reply Pekan Ini
            </h2>
          </div>
          <p class="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Total {{ activity.totalReplies }} balasan ({{ activity.totalStudentReplies }} Mahasiswa, {{ activity.totalLecturerReplies }} Dosen)
          </p>
        </div>

        <div class="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
          <span class="inline-flex items-center gap-1.5">
            <span class="w-2.5 h-2.5 rounded-sm bg-blue-500" />
            Mahasiswa
          </span>
          <span class="inline-flex items-center gap-1.5">
            <span class="w-2.5 h-2.5 rounded-sm bg-amber-400" />
            Dosen
          </span>
        </div>
      </div>

      <div v-if="activity.days.length === 0" class="py-6 text-center space-y-1.5">
        <UIcon
          :name="forumLocked ? 'i-lucide-lock' : 'i-lucide-bar-chart-3'"
          class="w-5 h-5 mx-auto text-slate-400"
        />
        <p class="text-xs text-slate-500 dark:text-slate-400">
          {{
            forumLocked
              ? 'Data aktivitas reply tidak tersedia karena forum diskusi sudah dikunci oleh dosen.'
              : 'Belum ada data waktu balasan untuk ditampilkan.'
          }}
        </p>
      </div>

      <div v-else class="overflow-x-auto pb-1">
        <div class="flex items-end justify-around gap-3 sm:gap-5 min-w-max sm:min-w-0 pt-6 border-b border-slate-200 dark:border-slate-800 pb-2 px-2">
          <div
            v-for="day in activity.days"
            :key="day.dateKey"
            class="flex flex-col items-center gap-1.5 min-w-[3.25rem]"
          >
            <span class="text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200">
              {{ day.total }}
            </span>

            <div class="h-32 w-8 sm:w-10 flex flex-col justify-end rounded-t-md overflow-hidden">
              <div
                v-if="day.lecturerCount > 0"
                class="w-full bg-amber-400 transition-all"
                :style="{ height: `${Math.max(4, day.lecturerHeightPct)}%` }"
                :title="`Dosen: ${day.lecturerCount}`"
              />
              <div
                v-if="day.studentCount > 0"
                class="w-full bg-blue-500 transition-all"
                :style="{ height: `${Math.max(4, day.studentHeightPct)}%` }"
                :title="`Mahasiswa: ${day.studentCount}`"
              />
              <div
                v-if="day.total === 0"
                class="w-full h-1 bg-slate-300 dark:bg-slate-700 rounded-full"
              />
            </div>
          </div>
        </div>

        <div class="flex items-start justify-around gap-3 sm:gap-5 min-w-max sm:min-w-0 pt-2 px-2">
          <div
            v-for="day in activity.days"
            :key="`${day.dateKey}-label`"
            class="flex flex-col items-center text-[11px] leading-tight text-slate-500 dark:text-slate-400 min-w-[3.25rem]"
          >
            <span>{{ day.dayLabel }}</span>
            <span class="tabular-nums">{{ day.dayNumber }}</span>
          </div>
        </div>
      </div>
    </div>
  </UCard>
</template>
