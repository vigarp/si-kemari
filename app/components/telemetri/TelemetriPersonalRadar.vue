<script setup lang="ts">
import { stripHtmlToPlainText } from '#shared/utils/html-text'
import {
  formatMentariTimestamp,
  type PersonalReplyStats,
} from '#shared/utils/telemetri-analytics'

const props = defineProps<{
  stats: PersonalReplyStats
  userName: string
  activeNim: string
  overrideNim: string
  meetingCompleted?: boolean
  forumLocked?: boolean
}>()

const emit = defineEmits<{
  'update:overrideNim': [value: string]
}>()

const editNimOpen = ref(false)
const nimDraft = ref('')
const activeTopicFilter = ref<string>('all')

const topicEntries = computed(() => Object.entries(props.stats.topicBreakdown))

const visibleThreads = computed(() => {
  if (activeTopicFilter.value === 'all') return props.stats.threads
  return props.stats.threads.filter((t) => t.topicJudul === activeTopicFilter.value)
})

const isMeetingSettled = computed(
  () => !props.stats.isEligible && Boolean(props.meetingCompleted) && props.stats.myReplyCount === 0,
)

const eligibilityState = computed<{
  label: string
  color: 'success' | 'warning' | 'neutral'
  icon: string
  cardClass: string
  description: string
}>(() => {
  if (props.stats.isEligible) {
    return {
      label: 'Memenuhi Syarat',
      color: 'success',
      icon: 'i-lucide-check-circle-2',
      cardClass: 'border-emerald-500/40 bg-emerald-50/50 dark:bg-emerald-950/20',
      description: 'Minimal 2x reply tercapai. Anda berhak mengikuti post-test & kuesioner.',
    }
  }
  if (props.meetingCompleted) {
    const suffix = props.forumLocked ? ' Forum telah dikunci oleh dosen.' : ''
    return {
      label: 'Pertemuan Selesai',
      color: 'success',
      icon: 'i-lucide-check-circle-2',
      cardClass: 'border-emerald-500/40 bg-emerald-50/50 dark:bg-emerald-950/20',
      description: `Post-Test & Kuesioner sudah selesai.${suffix}`,
    }
  }
  if (props.forumLocked) {
    return {
      label: 'Forum Terkunci',
      color: 'neutral',
      icon: 'i-lucide-lock',
      cardClass: 'border-slate-300 dark:border-slate-700 bg-slate-100/50 dark:bg-slate-900/40',
      description: 'Forum diskusi belum dibuka atau telah dikunci oleh dosen.',
    }
  }
  return {
    label: 'Belum Memenuhi',
    color: 'warning',
    icon: 'i-lucide-clock',
    cardClass: 'border-amber-500/40 bg-amber-50/50 dark:bg-amber-950/20',
    description: 'Kirim minimal 2 balasan forum untuk memenuhi syarat presensi.',
  }
})

const progressPercent = computed(() => {
  if (props.meetingCompleted) return 100
  return Math.min(100, (props.stats.myReplyCount / 2) * 100)
})

function openNimEditor(): void {
  nimDraft.value = props.activeNim
  editNimOpen.value = true
}

function applyNimOverride(): void {
  emit('update:overrideNim', nimDraft.value.trim())
  editNimOpen.value = false
}

function resetNimOverride(): void {
  emit('update:overrideNim', '')
  nimDraft.value = ''
  editNimOpen.value = false
}

watch(
  () => props.stats.topicBreakdown,
  (map) => {
    if (activeTopicFilter.value !== 'all' && !(activeTopicFilter.value in map)) {
      activeTopicFilter.value = 'all'
    }
  },
)
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2 min-w-0">
          <UIcon name="i-lucide-user-check" class="w-4 h-4 text-primary-500 shrink-0" />
          <h2 class="text-sm font-bold">
            Radar Pribadi Anda{{ userName && !overrideNim ? ` (${userName})` : '' }}
          </h2>
          <span v-if="activeNim" class="text-xs font-mono text-slate-500 dark:text-slate-400">
            (NIM: {{ activeNim }})
          </span>
          <UBadge v-if="overrideNim" color="warning" variant="subtle" size="xs">
            Mode Cek NIM
          </UBadge>
        </div>

        <UButton
          size="xs"
          color="neutral"
          variant="outline"
          icon="i-lucide-user-cog"
          @click="openNimEditor"
        >
          Ganti NIM
        </UButton>
      </div>
    </template>

    <div class="space-y-4">
      <form
        v-if="editNimOpen"
        class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-3 rounded-lg bg-slate-100 dark:bg-slate-800/70"
        @submit.prevent="applyNimOverride"
      >
        <UInput
          v-model="nimDraft"
          placeholder="Masukkan NIM untuk dicek..."
          size="sm"
          class="flex-1 font-mono"
        />
        <div class="flex gap-2">
          <UButton type="submit" size="xs" color="primary">Terapkan</UButton>
          <UButton
            v-if="overrideNim"
            type="button"
            size="xs"
            color="warning"
            variant="soft"
            @click="resetNimOverride"
          >
            Reset ke Token
          </UButton>
          <UButton type="button" size="xs" color="neutral" variant="ghost" @click="editNimOpen = false">
            Batal
          </UButton>
        </div>
      </form>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div
          class="rounded-lg border p-3.5 space-y-1.5"
          :class="eligibilityState.cardClass"
        >
          <div class="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Status Kelayakan
          </div>
          <UBadge
            :color="eligibilityState.color"
            variant="subtle"
            size="sm"
            :icon="eligibilityState.icon"
          >
            {{ eligibilityState.label }}
          </UBadge>
          <p class="text-xs text-slate-600 dark:text-slate-400">
            {{ eligibilityState.description }}
          </p>
        </div>

        <div class="rounded-lg border border-slate-200 dark:border-slate-800 p-3.5 space-y-2">
          <div class="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Total Balasan Anda
          </div>
          <div v-if="isMeetingSettled" class="flex items-baseline gap-1.5">
            <span class="text-2xl font-bold text-emerald-600 dark:text-emerald-400">Tuntas</span>
            <span class="text-xs text-slate-500 dark:text-slate-400">Post-Test &amp; Kuesioner selesai</span>
          </div>
          <div v-else class="flex items-baseline gap-1.5">
            <span class="text-2xl font-bold tabular-nums">{{ stats.myReplyCount }}</span>
            <span class="text-xs text-slate-500 dark:text-slate-400">/ 2x target minimum</span>
          </div>
          <div class="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              class="h-full rounded-full transition-all"
              :class="stats.isEligible || meetingCompleted ? 'bg-emerald-500' : 'bg-amber-500'"
              :style="{ width: `${progressPercent}%` }"
            />
          </div>
        </div>

        <div class="rounded-lg border border-slate-200 dark:border-slate-800 p-3.5 space-y-2">
          <div class="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Rincian Per Topik
          </div>
          <p v-if="topicEntries.length === 0" class="text-xs text-slate-500">
            {{
              forumLocked
                ? 'Data topik tidak tersedia karena forum sudah dikunci.'
                : 'Belum ada balasan tercatat.'
            }}
          </p>
          <div v-else class="space-y-1.5">
            <div
              v-for="[title, count] in topicEntries"
              :key="title"
              class="flex items-center justify-between gap-2 text-xs"
            >
              <span class="truncate text-slate-700 dark:text-slate-300">{{ title }}</span>
              <UBadge color="info" variant="subtle" size="xs" class="shrink-0">
                {{ count }}x reply
              </UBadge>
            </div>
          </div>
        </div>
      </div>

      <div class="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <UIcon name="i-lucide-message-square-text" class="w-3.5 h-3.5" />
            <span>Balasan Anda di Pertemuan Ini</span>
          </div>

          <div v-if="topicEntries.length > 0" class="flex flex-wrap gap-1.5">
            <UButton
              v-if="topicEntries.length > 1"
              size="xs"
              :color="activeTopicFilter === 'all' ? 'primary' : 'neutral'"
              :variant="activeTopicFilter === 'all' ? 'soft' : 'ghost'"
              @click="activeTopicFilter = 'all'"
            >
              Semua ({{ stats.myReplyCount }})
            </UButton>
            <UButton
              v-for="[title, count] in topicEntries"
              :key="title"
              size="xs"
              :color="activeTopicFilter === title ? 'primary' : 'neutral'"
              :variant="activeTopicFilter === title ? 'soft' : 'outline'"
              @click="activeTopicFilter = title"
            >
              {{ title }} · {{ count }} balasan
            </UButton>
          </div>
        </div>

        <p v-if="visibleThreads.length === 0" class="text-xs text-slate-500 dark:text-slate-400 py-3">
          <span v-if="meetingCompleted && forumLocked">
            Riwayat balasan tidak tersedia karena forum telah dikunci oleh dosen, namun pertemuan ini sudah tercatat selesai (Post-Test &amp; Kuesioner Selesai).
          </span>
          <span v-else>
            Belum ada balasan forum tercatat untuk NIM {{ activeNim || '-' }} pada pertemuan ini.
          </span>
        </p>

        <div v-else class="space-y-3">
          <article
            v-for="thread in visibleThreads"
            :key="thread.id"
            class="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3.5 space-y-2.5"
          >
            <div class="flex items-center justify-between gap-2 text-xs">
              <div class="flex items-center gap-2">
                <span class="font-semibold text-blue-600 dark:text-blue-400">
                  Balasan #{{ thread.index }}
                </span>
                <span v-if="topicEntries.length > 1" class="text-slate-500">
                  · {{ thread.topicJudul }}
                </span>
              </div>
              <span v-if="thread.createdAt" class="text-[11px] font-mono text-slate-500">
                {{ formatMentariTimestamp(thread.createdAt) }}
              </span>
            </div>

            <p class="text-xs sm:text-sm whitespace-pre-line leading-relaxed text-slate-800 dark:text-slate-200">
              {{ stripHtmlToPlainText(thread.konten) }}
            </p>

            <div
              v-if="thread.children.length > 0"
              class="pl-3 sm:pl-4 border-l-2 border-slate-300 dark:border-slate-700 space-y-2 pt-1"
            >
              <div
                v-for="child in thread.children"
                :key="child.id"
                class="rounded-lg p-3 space-y-1 text-xs"
                :class="
                  child.isDosen
                    ? 'border border-amber-500/40 bg-amber-50/60 dark:bg-amber-950/20'
                    : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60'
                "
              >
                <div class="flex items-center justify-between gap-2">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <UIcon name="i-lucide-corner-down-right" class="w-3.5 h-3.5 text-slate-400" />
                    <span class="font-semibold">{{ child.author }}</span>
                    <UBadge v-if="child.isDosen" color="warning" variant="subtle" size="xs">
                      DOSEN
                    </UBadge>
                    <UBadge v-else-if="child.isSelf" color="info" variant="subtle" size="xs">
                      ANDA
                    </UBadge>
                  </div>
                  <span v-if="child.createdAt" class="text-[11px] font-mono text-slate-500 shrink-0">
                    {{ formatMentariTimestamp(child.createdAt) }}
                  </span>
                </div>
                <p class="whitespace-pre-line leading-relaxed text-slate-700 dark:text-slate-300">
                  {{ stripHtmlToPlainText(child.konten) }}
                </p>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  </UCard>
</template>
