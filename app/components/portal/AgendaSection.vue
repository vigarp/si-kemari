<script setup lang="ts">
import type { AgendaItem } from '#shared/types/domain'
import { getAgendaWeekStatus, getPekanLabel, getPekanSortOrder } from '#shared/utils/week'
import { formatIndonesianDate } from '#shared/utils/whatsapp-formatter'

const { agendas, activeWeek, activeWeekInfo, loading } = usePortalData()
const filterMode = ref<'active' | 'all'>('active')

const filteredAgendas = computed<AgendaItem[]>(() => {
  if (filterMode.value === 'all' || !activeWeek.value) return agendas.value
  const minOrder = getPekanSortOrder(activeWeek.value.weekCode)
  return agendas.value.filter((item) => getPekanSortOrder(item.weekCode) >= minOrder)
})

function formatDeadline(item: AgendaItem): string {
  if (item.deadlineType === 'week_only' || !item.deadlineDate) {
    return getPekanLabel(item.weekCode)
  }
  const dateLabel = formatIndonesianDate(item.deadlineDate) || item.deadlineDate
  if (item.deadlineType === 'datetime' && item.deadlineTime) {
    return `${dateLabel} · ${item.deadlineTime} WIB`
  }
  return dateLabel
}

function getStatusMeta(weekCode: string): { label: string; color: 'success' | 'warning' | 'neutral' } {
  if (!activeWeek.value) return { label: getPekanLabel(weekCode), color: 'neutral' }
  const status = getAgendaWeekStatus(weekCode, activeWeek.value.weekCode, activeWeekInfo.value.status)
  if (status === 'ongoing') return { label: 'Ongoing', color: 'success' }
  if (status === 'upcoming') return { label: 'Upcoming', color: 'warning' }
  return { label: 'Selesai', color: 'neutral' }
}
</script>

<template>
  <section id="agenda" class="space-y-4 scroll-mt-20">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <div>
        <h2 class="text-lg font-bold tracking-tight">Agenda &amp; Tugas Kelas</h2>
        <p class="text-xs text-slate-600 dark:text-slate-400">
          Daftar tugas, praktikum, dan pengingat penting per pekan.
        </p>
      </div>

      <div class="flex items-center gap-1.5">
        <UButton
          size="xs"
          :color="filterMode === 'active' ? 'primary' : 'neutral'"
          :variant="filterMode === 'active' ? 'soft' : 'ghost'"
          @click="filterMode = 'active'"
        >
          Pekan Aktif+
        </UButton>
        <UButton
          size="xs"
          :color="filterMode === 'all' ? 'primary' : 'neutral'"
          :variant="filterMode === 'all' ? 'soft' : 'ghost'"
          @click="filterMode = 'all'"
        >
          Semua Pekan
        </UButton>
      </div>
    </div>

    <div v-if="loading" class="space-y-2">
      <USkeleton v-for="n in 3" :key="n" class="h-20 rounded-lg" />
    </div>

    <UCard v-else-if="filteredAgendas.length === 0" class="text-center py-6">
      <p class="text-sm text-slate-600 dark:text-slate-400">
        Belum ada agenda tugas pada filter ini.
      </p>
    </UCard>

    <div v-else class="space-y-2.5">
      <UCard v-for="item in filteredAgendas" :key="item.id">
        <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <UBadge
                :color="getStatusMeta(item.weekCode).color"
                variant="subtle"
                size="md"
                class="font-semibold"
              >
                {{ getPekanLabel(item.weekCode) }} · {{ getStatusMeta(item.weekCode).label }}
              </UBadge>
              <UBadge
                v-if="item.meetingNo"
                color="neutral"
                variant="outline"
                size="md"
                class="font-medium"
              >
                Pertemuan {{ item.meetingNo }}
              </UBadge>
              <span class="text-xs font-medium text-primary-600 dark:text-primary-400">
                {{ item.courseNameSnapshot }}
              </span>
            </div>
            <h3 class="text-sm font-semibold" :class="{ 'line-through opacity-60': item.isCompleted }">
              {{ item.title }}
            </h3>
            <p v-if="item.description" class="text-xs text-slate-600 dark:text-slate-400">
              {{ item.description }}
            </p>
          </div>

          <UBadge
            :color="item.deadlineType === 'datetime' ? 'error' : item.deadlineType === 'date_only' ? 'warning' : 'success'"
            variant="soft"
            size="md"
            class="shrink-0"
          >
            {{ formatDeadline(item) }}
          </UBadge>
        </div>
      </UCard>
    </div>
  </section>
</template>
