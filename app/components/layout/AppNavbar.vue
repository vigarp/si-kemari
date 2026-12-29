<script setup lang="ts">
const colorMode = useColorMode()
const { user, isAuthenticated, isAdmin, logout } = useAuth()
const {
  semesters,
  availableClasses,
  selectedSemesterId,
  selectedClassId,
  selectedSemester,
  selectedClass,
  selectSemester,
  selectClass,
} = useAcademicContext()

const isDropdownOpen = ref(false)
const dropdownRef = ref<HTMLElement | null>(null)

const isDark = computed({
  get: () => colorMode.value === 'dark',
  set: (value: boolean) => {
    colorMode.preference = value ? 'dark' : 'light'
  },
})

const firstName = computed(() => user.value?.fullName?.split(' ')[0] || (isAdmin.value ? 'Pengurus' : 'Mahasiswa'))
const semesterCode = computed(() => selectedSemester.value?.code ?? '20261')

const semesterOptions = computed(() =>
  semesters.value.map((s) => ({ label: s.code, value: s.id })),
)

const classOptions = computed(() =>
  availableClasses.value.map((c) => ({ label: c.code, value: c.id })),
)

const campusLinks = computed(() => [
  { label: 'Satu UNPAM', href: 'https://satu.unpam.ac.id/' },
  { label: 'Kredensia', href: 'https://kredensia.id/' },
  {
    label: 'Kalender Akademik',
    href: `https://mentari.unpam.ac.id/u-courses/KALENDER-AKADEMIK-${semesterCode.value}?accord_pertemuan=KALENDER_AKADEMIK`,
  },
])

const prodiLinks = [
  { label: 'LINK-SI', href: 'https://link.si-unpam.my.id/' },
  { label: 'SIMONEV', href: 'https://monev-sisteminformasi.unpam.ac.id/layanan-mahasiswa' },
]

const adminExternalLinks = [
  { label: 'Kontak Dosen', href: 'https://bit.ly/RekapData-DosenPengampu' },
  { label: 'Monitoring Kehadiran Dosen', href: 'https://forms.gle/uMP9iQ3PF8fSBwJV6' },
]

function toggleDropdown(): void {
  isDropdownOpen.value = !isDropdownOpen.value
}

function closeDropdown(): void {
  isDropdownOpen.value = false
}

function handleOutsideClick(event: MouseEvent): void {
  const target = event.target as Node | null
  if (dropdownRef.value && target && !dropdownRef.value.contains(target)) {
    closeDropdown()
  }
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    closeDropdown()
  }
}

async function handleLogout(): Promise<void> {
  closeDropdown()
  await logout()
  await navigateTo('/')
}

onMounted(() => {
  document.addEventListener('click', handleOutsideClick)
  document.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleOutsideClick)
  document.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <header class="sticky top-0 z-50 w-full bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 transition-colors">
    <div class="h-14 w-full max-w-285 mx-auto px-3.5 sm:px-6 flex items-center justify-between gap-2">
      <!-- Brand / Dynamic Class Identity -->
      <NuxtLink
        to="/"
        class="flex items-center gap-2 group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 rounded-md shrink-0"
      >
        <div class="flex items-center gap-1.5 px-2.5 py-1 bg-slate-100/80 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-md group-hover:border-primary-500 transition-colors">
          <span class="text-xs font-semibold text-primary-600 dark:text-primary-400 font-mono tracking-tight">
            {{ selectedClass?.code ?? 'SI-KEMARI' }}
          </span>
          <span class="text-xs text-slate-400" aria-hidden="true">•</span>
          <span class="text-xs font-semibold text-slate-900 dark:text-slate-100">
            Portal Kelas
          </span>
        </div>
      </NuxtLink>

      <!-- Right Actions -->
      <div class="flex items-center gap-2">
        <!-- User Badge when authenticated -->
        <NuxtLink
          v-if="isAuthenticated"
          :to="isAdmin ? '/pengurus' : '/mahasiswa'"
          class="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-800 dark:text-slate-200 hover:border-primary-500 transition-colors"
          :title="isAdmin ? 'Buka Zona Pengurus' : 'Buka Portal Mahasiswa'"
        >
          <UIcon
            :name="isAdmin ? 'i-lucide-shield-check' : 'i-lucide-user'"
            class="size-3.5"
            :class="isAdmin ? 'text-primary-600 dark:text-primary-400' : 'text-slate-500 dark:text-slate-400'"
            aria-hidden="true"
          />
          <span class="max-w-27.5 truncate">{{ firstName }}</span>
        </NuxtLink>

        <!-- Telemetri Quick Link -->
        <NuxtLink
          to="/telemetri"
          class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-800 dark:text-slate-200 hover:border-primary-500 transition-colors"
          title="Telemetri (Teleskop Mentari)"
        >
          <UIcon
            name="i-lucide-compass"
            class="size-4 text-primary-600 dark:text-primary-400"
            aria-hidden="true"
          />
          <span class="hidden min-[420px]:inline">Telemetri</span>
        </NuxtLink>

        <!-- Tautan Dropdown -->
        <div ref="dropdownRef" class="relative">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
            :class="isDropdownOpen ? 'border-primary-500' : 'border-slate-200 dark:border-slate-700/80 hover:border-primary-500'"
            :aria-expanded="isDropdownOpen"
            aria-haspopup="menu"
            aria-label="Menu navigasi tautan cepat"
            @click.stop="toggleDropdown"
          >
            <UIcon
              name="i-lucide-link"
              class="size-3.5 text-primary-600 dark:text-primary-400"
              aria-hidden="true"
            />
            <span>Tautan</span>
            <UIcon
              name="i-lucide-chevron-down"
              class="size-3.5 text-slate-500 dark:text-slate-400 transition-transform duration-150"
              :class="{ 'rotate-180': isDropdownOpen }"
              aria-hidden="true"
            />
          </button>

          <div
            v-if="isDropdownOpen"
            class="absolute right-0 mt-2 w-60 rounded-[10px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 shadow-xl py-1.5 z-50"
            role="menu"
          >
            <!-- User Info -->
            <div v-if="isAuthenticated" class="px-3 py-2 bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 mb-1">
              <p class="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                {{ user?.fullName || user?.username }}
              </p>
              <div class="flex items-center justify-between text-[11px] mt-0.5">
                <span :class="isAdmin ? 'text-primary-600 dark:text-primary-400 font-medium' : 'text-slate-500 dark:text-slate-400'">
                  {{ isAdmin ? 'Pengurus Kelas' : 'Mahasiswa' }}
                </span>
                <span v-if="user?.nim" class="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                  {{ user.nim }}
                </span>
              </div>
            </div>

            <!-- Multi-Semester / Multi-Class Selector -->
            <div
              v-if="semesterOptions.length > 0"
              class="px-3 py-2 border-b border-slate-200 dark:border-slate-800 mb-1 space-y-1.5"
              @click.stop
              @keydown.stop
            >
              <div class="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Konteks Kelas
              </div>
              <div class="flex items-center gap-1.5">
                <USelect
                  :model-value="selectedSemesterId ?? undefined"
                  :items="semesterOptions"
                  aria-label="Pilih semester"
                  size="xs"
                  class="flex-1"
                  @update:model-value="(val) => val && selectSemester(String(val))"
                />
                <USelect
                  v-if="classOptions.length > 0"
                  :model-value="selectedClassId ?? undefined"
                  :items="classOptions"
                  aria-label="Pilih kelas"
                  size="xs"
                  class="flex-1"
                  @update:model-value="(val) => val && selectClass(String(val))"
                />
              </div>
            </div>

            <!-- Primary Internal Links -->
            <NuxtLink
              to="/telemetri"
              class="flex items-center gap-2.5 px-3 py-2 text-sm text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
              role="menuitem"
              @click="closeDropdown"
            >
              <UIcon name="i-lucide-compass" class="size-4 text-primary-600 dark:text-primary-400" aria-hidden="true" />
              <span>Telemetri (Mentari)</span>
            </NuxtLink>

            <NuxtLink
              v-if="isAuthenticated"
              to="/mahasiswa"
              class="flex items-center gap-2.5 px-3 py-2 text-sm text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
              role="menuitem"
              @click="closeDropdown"
            >
              <UIcon name="i-lucide-graduation-cap" class="size-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
              <span>Portal Mahasiswa</span>
            </NuxtLink>

            <NuxtLink
              to="/pengurus"
              class="flex items-center gap-2.5 px-3 py-2 text-sm text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
              role="menuitem"
              @click="closeDropdown"
            >
              <UIcon name="i-lucide-shield-check" class="size-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
              <span>Zona Pengurus</span>
            </NuxtLink>

            <div class="my-1.5 border-t border-slate-200 dark:border-slate-800" />

            <!-- KAMPUS -->
            <div class="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Kampus
            </div>
            <a
              v-for="link in campusLinks"
              :key="link.href"
              :href="link.href"
              target="_blank"
              rel="noopener noreferrer"
              class="flex items-center justify-between px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white transition-colors"
              role="menuitem"
              @click="closeDropdown"
            >
              <span>{{ link.label }}</span>
              <UIcon name="i-lucide-external-link" class="size-3.5 opacity-70" aria-hidden="true" />
            </a>

            <div class="my-1.5 border-t border-slate-200 dark:border-slate-800" />

            <!-- PRODI -->
            <div class="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Prodi
            </div>
            <a
              v-for="link in prodiLinks"
              :key="link.href"
              :href="link.href"
              target="_blank"
              rel="noopener noreferrer"
              class="flex items-center justify-between px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white transition-colors"
              role="menuitem"
              @click="closeDropdown"
            >
              <span>{{ link.label }}</span>
              <UIcon name="i-lucide-external-link" class="size-3.5 opacity-70" aria-hidden="true" />
            </a>

            <!-- PENGURUS -->
            <template v-if="isAuthenticated && isAdmin">
              <div class="my-1.5 border-t border-slate-200 dark:border-slate-800" />
              <div class="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-primary-600 dark:text-primary-400">
                Pengurus
              </div>
              <NuxtLink
                to="/pengurus/presensi"
                class="flex items-center justify-between px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white transition-colors"
                role="menuitem"
                @click="closeDropdown"
              >
                <span>Presensi (m-hadir)</span>
                <UIcon name="i-lucide-clipboard-check" class="size-3.5 opacity-70" aria-hidden="true" />
              </NuxtLink>
              <a
                v-for="link in adminExternalLinks"
                :key="link.href"
                :href="link.href"
                target="_blank"
                rel="noopener noreferrer"
                class="flex items-center justify-between px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white transition-colors"
                role="menuitem"
                @click="closeDropdown"
              >
                <span>{{ link.label }}</span>
                <UIcon name="i-lucide-external-link" class="size-3.5 opacity-70" aria-hidden="true" />
              </a>
            </template>

            <div class="my-1.5 border-t border-slate-200 dark:border-slate-800" />

            <!-- Auth Footer Action -->
            <button
              v-if="isAuthenticated"
              type="button"
              class="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer text-left"
              role="menuitem"
              @click="handleLogout"
            >
              <UIcon name="i-lucide-log-out" class="size-4" aria-hidden="true" />
              <span>Keluar (Logout)</span>
            </button>
            <NuxtLink
              v-else
              to="/login"
              class="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-primary-600 dark:text-primary-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
              role="menuitem"
              @click="closeDropdown"
            >
              <UIcon name="i-lucide-log-in" class="size-4" aria-hidden="true" />
              <span>Masuk (NIM / Admin)</span>
            </NuxtLink>
          </div>
        </div>

        <!-- Theme Toggle Button -->
        <button
          type="button"
          class="w-8 h-8 inline-flex items-center justify-center rounded-md border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-950 hover:border-primary-500 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
          :aria-label="isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'"
          :title="isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'"
          @click="isDark = !isDark"
        >
          <UIcon
            :name="isDark ? 'i-lucide-sun' : 'i-lucide-moon'"
            class="size-4"
            :class="isDark ? 'text-amber-400' : 'text-slate-600'"
            aria-hidden="true"
          />
        </button>
      </div>
    </div>
  </header>
</template>
