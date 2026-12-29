<script setup lang="ts">
const colorMode = useColorMode()
const mobileMenuOpen = ref(false)

const { user, isAuthenticated, isAdmin, fetchMe, logout } = useAuth()
const {
  semesters,
  availableClasses,
  selectedSemesterId,
  selectedClassId,
  fetchContext,
  selectSemester,
  selectClass,
} = useAcademicContext()

const isDark = computed({
  get: () => colorMode.value === 'dark',
  set: (value: boolean) => {
    colorMode.preference = value ? 'dark' : 'light'
  },
})

const semesterOptions = computed(() =>
  semesters.value.map((s) => ({ label: s.code, value: s.id })),
)

const classOptions = computed(() =>
  availableClasses.value.map((c) => ({ label: c.code, value: c.id })),
)

const navLinks = computed(() => {
  const base = [
    { label: 'Beranda', to: '/' },
    { label: 'Telemetri', to: '/telemetri' },
  ]
  if (isAuthenticated.value) {
    base.push({ label: 'Mahasiswa', to: '/mahasiswa' })
  }
  if (isAdmin.value) {
    base.push({ label: 'Pengurus', to: '/pengurus' })
  }
  return base
})

async function handleLogout(): Promise<void> {
  mobileMenuOpen.value = false
  await logout()
  await navigateTo('/')
}

onMounted(async () => {
  await Promise.all([fetchMe(), fetchContext()])
})
</script>

<template>
  <div class="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
    <header
      class="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/90 backdrop-blur"
    >
      <div class="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <NuxtLink
            to="/"
            class="flex items-center gap-2 font-bold tracking-tight text-slate-900 dark:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 rounded shrink-0"
          >
            <img
              src="/icon.svg"
              alt="Logo SI-KEMARI"
              width="28"
              height="28"
              class="w-7 h-7 rounded-md"
            >
            <span>SI-KEMARI</span>
          </NuxtLink>

          <div
            v-if="semesterOptions.length > 0"
            class="hidden md:flex items-center gap-1.5"
          >
            <USelect
              :model-value="selectedSemesterId ?? undefined"
              :items="semesterOptions"
              aria-label="Pilih semester"
              size="xs"
              class="w-24"
              @update:model-value="(val) => val && selectSemester(String(val))"
            />
            <USelect
              v-if="classOptions.length > 0"
              :model-value="selectedClassId ?? undefined"
              :items="classOptions"
              aria-label="Pilih kelas"
              size="xs"
              class="w-32"
              @update:model-value="(val) => val && selectClass(String(val))"
            />
          </div>
        </div>

        <nav
          aria-label="Navigasi utama"
          class="hidden sm:flex items-center gap-1"
        >
          <UButton
            v-for="link in navLinks"
            :key="link.to"
            :to="link.to"
            variant="ghost"
            color="neutral"
            size="sm"
          >
            {{ link.label }}
          </UButton>
        </nav>

        <div class="flex items-center gap-1.5 shrink-0">
          <UButton
            :icon="isDark ? 'i-lucide-sun' : 'i-lucide-moon'"
            :aria-label="isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'"
            variant="ghost"
            color="neutral"
            size="sm"
            @click="isDark = !isDark"
          />

          <UButton
            v-if="isAuthenticated"
            variant="soft"
            color="neutral"
            size="xs"
            icon="i-lucide-log-out"
            class="hidden sm:inline-flex"
            @click="handleLogout"
          >
            {{ user?.nim ?? user?.username }}
          </UButton>
          <UButton
            v-else
            to="/login"
            color="primary"
            variant="soft"
            size="xs"
            class="hidden sm:inline-flex"
          >
            Masuk
          </UButton>

          <UButton
            class="sm:hidden"
            :icon="mobileMenuOpen ? 'i-lucide-x' : 'i-lucide-menu'"
            :aria-label="mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'"
            :aria-expanded="mobileMenuOpen"
            variant="ghost"
            color="neutral"
            size="sm"
            @click="mobileMenuOpen = !mobileMenuOpen"
          />
        </div>
      </div>

      <nav
        v-if="mobileMenuOpen"
        aria-label="Navigasi mobile"
        class="sm:hidden border-t border-slate-200 dark:border-slate-800 px-4 py-3 flex flex-col gap-2 bg-white dark:bg-slate-900"
      >
        <div
          v-if="semesterOptions.length > 0"
          class="flex items-center gap-2 pb-2 border-b border-slate-200 dark:border-slate-800"
        >
          <USelect
            :model-value="selectedSemesterId ?? undefined"
            :items="semesterOptions"
            aria-label="Pilih semester"
            size="sm"
            class="flex-1"
            @update:model-value="(val) => val && selectSemester(String(val))"
          />
          <USelect
            v-if="classOptions.length > 0"
            :model-value="selectedClassId ?? undefined"
            :items="classOptions"
            aria-label="Pilih kelas"
            size="sm"
            class="flex-1"
            @update:model-value="(val) => val && selectClass(String(val))"
          />
        </div>

        <UButton
          v-for="link in navLinks"
          :key="link.to"
          :to="link.to"
          variant="ghost"
          color="neutral"
          class="justify-start"
          @click="mobileMenuOpen = false"
        >
          {{ link.label }}
        </UButton>

        <UButton
          v-if="isAuthenticated"
          variant="soft"
          color="error"
          icon="i-lucide-log-out"
          class="justify-start"
          @click="handleLogout"
        >
          Keluar ({{ user?.nim ?? user?.username }})
        </UButton>
        <UButton
          v-else
          to="/login"
          color="primary"
          variant="soft"
          class="justify-start"
          @click="mobileMenuOpen = false"
        >
          Masuk
        </UButton>
      </nav>
    </header>

    <main class="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6">
      <slot />
    </main>

    <footer class="border-t border-slate-200 dark:border-slate-800 py-5 text-center text-xs text-slate-500 dark:text-slate-400">
      <div class="max-w-6xl mx-auto px-4">
        SI-KEMARI — Portal Akademik &amp; Manajemen Kelas Multi-Semester
      </div>
    </footer>
  </div>
</template>
