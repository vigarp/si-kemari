<script setup lang="ts">
definePageMeta({
  middleware: ['admin'],
})

useHead({
  title: 'Zona Pengurus — SI-KEMARI',
})

const { user } = useAuth()
const { selectedClass, fetchContext } = useAcademicContext()

type AdminTab = 'context' | 'agenda' | 'students' | 'courses' | 'calendar'
const activeTab = ref<AdminTab>('agenda')

const tabs: Array<{ value: AdminTab; label: string; icon: string }> = [
  { value: 'agenda', label: 'Agenda', icon: 'i-lucide-list-todo' },
  { value: 'students', label: 'Mahasiswa', icon: 'i-lucide-users' },
  { value: 'courses', label: 'MK & Dosen', icon: 'i-lucide-book-open' },
  { value: 'calendar', label: 'Kalender', icon: 'i-lucide-calendar' },
  { value: 'context', label: 'Semester & Kelas', icon: 'i-lucide-layers' },
]

onMounted(async () => {
  await fetchContext()
})
</script>

<template>
  <div class="space-y-4 pb-8">
    <UCard>
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div class="flex items-center gap-2 flex-wrap">
            <h1 class="text-xl font-bold tracking-tight">Zona Pengurus</h1>
            <UBadge v-if="selectedClass" color="primary" variant="subtle" size="xs">
              {{ selectedClass.code }}
            </UBadge>
          </div>
          <p class="text-xs text-slate-600 dark:text-slate-400">
            Halo, {{ user?.fullName ?? 'Pengurus' }} · Manajemen multi-semester dan multi-kelas.
          </p>
        </div>

        <div class="flex flex-wrap gap-2">
          <UButton to="/pengurus/presensi" size="xs" color="primary" icon="i-lucide-clipboard-check">
            Presensi (m-hadir)
          </UButton>
          <UButton to="/" size="xs" color="neutral" variant="outline" icon="i-lucide-home">
            Portal
          </UButton>
        </div>
      </div>
    </UCard>

    <div class="overflow-x-auto pb-1">
      <div class="inline-flex items-center gap-1.5 min-w-max">
        <UButton
          v-for="tab in tabs"
          :key="tab.value"
          size="xs"
          :color="activeTab === tab.value ? 'primary' : 'neutral'"
          :variant="activeTab === tab.value ? 'solid' : 'soft'"
          :icon="tab.icon"
          @click="activeTab = tab.value"
        >
          {{ tab.label }}
        </UButton>
      </div>
    </div>

    <AdminAgendaTab v-if="activeTab === 'agenda'" />
    <AdminStudentsTab v-else-if="activeTab === 'students'" />
    <AdminCoursesTab v-else-if="activeTab === 'courses'" />
    <AdminCalendarTab v-else-if="activeTab === 'calendar'" />
    <AdminSemesterClassTab v-else />
  </div>
</template>
