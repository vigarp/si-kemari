<script setup lang="ts">
const visible = ref(false)

function handleScroll(): void {
  visible.value = window.scrollY > 300
}

function scrollToTop(): void {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

onMounted(() => {
  handleScroll()
  window.addEventListener('scroll', handleScroll, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', handleScroll)
})
</script>

<template>
  <Transition
    enter-active-class="transition duration-200 ease-out"
    enter-from-class="opacity-0 translate-y-2"
    enter-to-class="opacity-100 translate-y-0"
    leave-active-class="transition duration-150 ease-in"
    leave-from-class="opacity-100 translate-y-0"
    leave-to-class="opacity-0 translate-y-2"
  >
    <button
      v-if="visible"
      type="button"
      aria-label="Kembali ke atas"
      title="Kembali ke atas"
      class="fixed bottom-5 right-5 z-40 inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white/90 dark:bg-slate-900/90 text-slate-600 dark:text-slate-300 shadow-lg backdrop-blur-sm hover:border-blue-500/60 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
      @click="scrollToTop"
    >
      <UIcon name="i-lucide-chevron-up" class="w-5 h-5" />
    </button>
  </Transition>
</template>
