<script setup lang="ts">
const { fetchMe } = useAuth()
const { fetchContext } = useAcademicContext()

onMounted(async () => {
  await Promise.all([fetchMe(), fetchContext()])
})
</script>

<template>
  <div class="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
    <LayoutAppNavbar />

    <main class="flex-1 w-full max-w-[1140px] mx-auto px-3.5 sm:px-6 py-6">
      <slot />
    </main>

    <footer class="border-t border-slate-200 dark:border-slate-800 py-5 text-center text-xs text-slate-500 dark:text-slate-400">
      <div class="max-w-[1140px] mx-auto px-3.5 sm:px-6">
        SI-KEMARI — Portal Akademik &amp; Manajemen Kelas Multi-Semester
      </div>
    </footer>

    <LayoutBackToTop />
  </div>
</template>
