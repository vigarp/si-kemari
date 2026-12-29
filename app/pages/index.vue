<script setup lang="ts">
useHead({
  title: 'SI-KEMARI — Portal Akademik & Manajemen Kelas',
})

const { selectedClassId, selectedSemesterId, fetchContext } = useAcademicContext()
const { refreshPortalData } = usePortalData()

onMounted(async () => {
  await fetchContext()
  await refreshPortalData()
})

watch([selectedClassId, selectedSemesterId], async () => {
  await refreshPortalData()
})
</script>

<template>
  <div class="space-y-8 pb-8">
    <PortalHeroSection />
    <PortalScheduleSection />
    <PortalAgendaSection />
    <PortalCalendarSection />
  </div>
</template>
