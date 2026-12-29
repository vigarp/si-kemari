<script setup lang="ts">
const { fetchMe } = useAuth()
const { selectedClass, fetchContext } = useAcademicContext()
const currentYear = new Date().getFullYear()

useHead({
  titleTemplate: (pageTitle) => {
    const prefix = selectedClass.value?.code ?? 'SI-KEMARI'
    return pageTitle ? `${prefix} — ${pageTitle}` : `${prefix} — Portal Akademik`
  },
})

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

    <footer class="border-t border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 py-5 text-xs text-slate-600 dark:text-slate-400">
      <div class="max-w-[1140px] mx-auto px-3.5 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
        <p>
          <span class="font-medium text-slate-800 dark:text-slate-200">
            &copy; {{ currentYear }} SI-KEMARI (Sistem Informasi Kelas {{ selectedClass?.code ?? 'UNPAM' }})
          </span>
          <span class="mx-1.5 opacity-60">&bull;</span>
          <span>&ldquo;Sistem Informasi Kelas: Biar Ga Usah Kesana-Kemari&rdquo;</span>
        </p>
        <p class="shrink-0">Universitas Pamulang</p>
      </div>
    </footer>

    <LayoutBackToTop />
  </div>
</template>
