<script setup lang="ts">
import type { ApiSuccess } from '#shared/types/api'
import { formatIndonesianDate } from '#shared/utils/whatsapp-formatter'

definePageMeta({
  middleware: ['auth'],
})

useHead({
  title: 'Portal Mahasiswa — SI-KEMARI',
})

interface PersonalSessionEntry {
  sessionId: string
  date: string
  meetingNo: number | null
  status: 'present' | 'permit' | 'sick' | 'absent'
  note: string | null
}

interface PersonalCourseRecap {
  courseId: string
  courseCode: string | null
  courseName: string
  sks: number
  totalSessions: number
  present: number
  permit: number
  sick: number
  absent: number
  attendanceRate: number
  sessions: PersonalSessionEntry[]
}

interface PersonalClassRecap {
  classId: string
  classCode: string
  className: string
  semesterId: string
  semesterCode: string
  semesterName: string
  courses: PersonalCourseRecap[]
}

const { user, fetchMe, updateProfile, changePassword } = useAuth()
const { semesters, fetchContext } = useAcademicContext()

const activeTab = ref<'attendance' | 'mentari' | 'profile'>('attendance')
const filterSemesterId = ref<string>('all')
const recaps = ref<PersonalClassRecap[]>([])
const loadingRecap = ref(false)

const mentariInput = ref('')
const mentariStatus = ref<{ type: 'success' | 'error'; text: string } | null>(null)
const savingMentari = ref(false)

const profileForm = reactive({
  fullName: '',
  phone: '',
})
const profileStatus = ref<{ type: 'success' | 'error'; text: string } | null>(null)
const savingProfile = ref(false)

const passwordForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
})
const passwordStatus = ref<{ type: 'success' | 'error'; text: string } | null>(null)
const savingPassword = ref(false)

const semesterFilterOptions = computed(() => [
  { label: 'Semua Semester', value: 'all' },
  ...semesters.value.map((s) => ({ label: `${s.code} — ${s.name}`, value: s.id })),
])

const statusLabelMap = {
  present: { label: 'Hadir', color: 'success' as const },
  permit: { label: 'Izin', color: 'info' as const },
  sick: { label: 'Sakit', color: 'warning' as const },
  absent: { label: 'Alpa', color: 'error' as const },
}

async function loadRecaps(): Promise<void> {
  loadingRecap.value = true
  try {
    const query =
      filterSemesterId.value !== 'all' ? { semesterId: filterSemesterId.value } : {}
    const res = await $fetch<ApiSuccess<PersonalClassRecap[]>>('/api/mahasiswa/attendance', {
      query,
    })
    recaps.value = res.data
  } catch {
    recaps.value = []
  } finally {
    loadingRecap.value = false
  }
}

async function handleSaveMentariToken(): Promise<void> {
  mentariStatus.value = null
  savingMentari.value = true
  try {
    await $fetch('/api/auth/mentari-token', {
      method: 'PUT',
      body: { rawInput: mentariInput.value },
    })
    mentariInput.value = ''
    await fetchMe(true)
    mentariStatus.value = {
      type: 'success',
      text: 'Token Mentari berhasil dienkripsi dan disimpan ke akun Anda.',
    }
  } catch (err) {
    mentariStatus.value = {
      type: 'error',
      text: err instanceof Error ? err.message : 'Gagal menyimpan token Mentari.',
    }
  } finally {
    savingMentari.value = false
  }
}

async function handleDeleteMentariToken(): Promise<void> {
  mentariStatus.value = null
  try {
    await $fetch('/api/auth/mentari-token', { method: 'DELETE' })
    await fetchMe(true)
    mentariStatus.value = { type: 'success', text: 'Token Mentari berhasil dihapus dari akun.' }
  } catch {
    mentariStatus.value = { type: 'error', text: 'Gagal menghapus token Mentari.' }
  }
}

async function handleSaveProfile(): Promise<void> {
  profileStatus.value = null
  savingProfile.value = true
  try {
    const res = await updateProfile({
      fullName: profileForm.fullName.trim(),
      phone: profileForm.phone.trim() || null,
    })
    profileStatus.value = res.ok
      ? { type: 'success', text: 'Profil berhasil diperbarui.' }
      : { type: 'error', text: res.message }
  } finally {
    savingProfile.value = false
  }
}

async function handleChangePassword(): Promise<void> {
  passwordStatus.value = null
  if (passwordForm.newPassword !== passwordForm.confirmPassword) {
    passwordStatus.value = { type: 'error', text: 'Konfirmasi kata sandi baru tidak cocok.' }
    return
  }
  savingPassword.value = true
  try {
    const res = await changePassword(passwordForm.oldPassword, passwordForm.newPassword)
    if (res.ok) {
      passwordStatus.value = { type: 'success', text: 'Kata sandi berhasil diperbarui.' }
      passwordForm.oldPassword = ''
      passwordForm.newPassword = ''
      passwordForm.confirmPassword = ''
    } else {
      passwordStatus.value = { type: 'error', text: res.message }
    }
  } finally {
    savingPassword.value = false
  }
}

watch(filterSemesterId, loadRecaps)

onMounted(async () => {
  await Promise.all([fetchContext(), fetchMe(true)])
  profileForm.fullName = user.value?.fullName ?? ''
  profileForm.phone = user.value?.phone ?? ''
  await loadRecaps()
})
</script>

<template>
  <div class="space-y-5 pb-8">
    <UCard>
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold tracking-tight">Portal Mahasiswa</h1>
          <p class="text-xs text-slate-600 dark:text-slate-400">
            {{ user?.fullName }}
            <span v-if="user?.nim" class="font-mono"> · {{ user.nim }}</span>
          </p>
        </div>

        <div class="flex flex-wrap gap-1.5">
          <UButton
            size="xs"
            :color="activeTab === 'attendance' ? 'primary' : 'neutral'"
            :variant="activeTab === 'attendance' ? 'solid' : 'soft'"
            icon="i-lucide-clipboard-check"
            @click="activeTab = 'attendance'"
          >
            Presensi Pribadi
          </UButton>
          <UButton
            size="xs"
            :color="activeTab === 'mentari' ? 'primary' : 'neutral'"
            :variant="activeTab === 'mentari' ? 'solid' : 'soft'"
            icon="i-lucide-key-round"
            @click="activeTab = 'mentari'"
          >
            Token Mentari
          </UButton>
          <UButton
            size="xs"
            :color="activeTab === 'profile' ? 'primary' : 'neutral'"
            :variant="activeTab === 'profile' ? 'solid' : 'soft'"
            icon="i-lucide-user-cog"
            @click="activeTab = 'profile'"
          >
            Profil &amp; Sandi
          </UButton>
        </div>
      </div>
    </UCard>

    <div v-if="activeTab === 'attendance'" class="space-y-4">
      <div class="flex items-center justify-between gap-2">
        <h2 class="text-sm font-bold">Rekap Kehadiran Lintas Semester</h2>
        <USelect
          v-model="filterSemesterId"
          :items="semesterFilterOptions"
          size="xs"
          class="w-52"
        />
      </div>

      <div v-if="loadingRecap" class="space-y-2">
        <USkeleton v-for="n in 3" :key="n" class="h-24 rounded-lg" />
      </div>

      <UCard v-else-if="recaps.length === 0" class="text-center py-8">
        <p class="text-sm text-slate-600 dark:text-slate-400">
          Belum ada data keanggotaan kelas atau presensi tercatat.
        </p>
      </UCard>

      <div v-else class="space-y-4">
        <UCard v-for="cls in recaps" :key="cls.classId">
          <template #header>
            <div class="flex items-center justify-between gap-2">
              <div class="font-bold text-sm">{{ cls.className }}</div>
              <UBadge color="neutral" variant="subtle" size="xs">
                {{ cls.semesterName }}
              </UBadge>
            </div>
          </template>

          <div class="divide-y divide-slate-200 dark:divide-slate-800">
            <div v-for="crs in cls.courses" :key="crs.courseId" class="py-3 space-y-2">
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div class="text-sm font-semibold">{{ crs.courseName }}</div>
                  <div class="text-[11px] text-slate-500">
                    {{ crs.totalSessions }} sesi · H: {{ crs.present }} · I: {{ crs.permit }} · S: {{ crs.sick }} · A: {{ crs.absent }}
                  </div>
                </div>
                <UBadge :color="crs.attendanceRate >= 75 ? 'success' : 'error'" variant="subtle">
                  {{ crs.attendanceRate }}%
                </UBadge>
              </div>

              <div v-if="crs.sessions.length > 0" class="flex flex-wrap gap-1.5">
                <UBadge
                  v-for="s in crs.sessions"
                  :key="s.sessionId"
                  :color="statusLabelMap[s.status].color"
                  variant="soft"
                  size="xs"
                >
                  {{ s.meetingNo ? `P${s.meetingNo}` : formatIndonesianDate(s.date) }} · {{ statusLabelMap[s.status].label }}
                </UBadge>
              </div>
            </div>
          </div>
        </UCard>
      </div>
    </div>

    <UCard v-else-if="activeTab === 'mentari'">
      <template #header>
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-sm font-bold">Sinkronisasi Token Mentari (AES-256-GCM)</h2>
          <UBadge :color="user?.hasMentariToken ? 'success' : 'neutral'" variant="subtle" size="xs">
            {{ user?.hasMentariToken ? 'Tersimpan' : 'Belum Ada' }}
          </UBadge>
        </div>
      </template>

      <div class="space-y-4">
        <UAlert
          v-if="mentariStatus"
          :color="mentariStatus.type === 'success' ? 'success' : 'error'"
          variant="subtle"
          :description="mentariStatus.text"
        />

        <p class="text-xs text-slate-600 dark:text-slate-400">
          Token Mentari Anda dienkripsi dengan AES-256-GCM di server sehingga dapat digunakan otomatis saat membuka halaman Telemetri dari perangkat lain.
        </p>

        <form class="space-y-3" @submit.prevent="handleSaveMentariToken">
          <UFormField label="Token Baru / JSON Access Mentari">
            <UTextarea
              v-model="mentariInput"
              :rows="3"
              placeholder='Tempel token JWT atau JSON localStorage.getItem("access")'
              class="w-full font-mono text-xs"
            />
          </UFormField>

          <div class="flex flex-wrap items-center gap-2">
            <UButton type="submit" color="primary" size="sm" :loading="savingMentari">
              Simpan Terenkripsi
            </UButton>
            <UButton
              v-if="user?.hasMentariToken"
              type="button"
              color="error"
              variant="soft"
              size="sm"
              @click="handleDeleteMentariToken"
            >
              Hapus dari Akun
            </UButton>
            <UButton to="/telemetri" color="neutral" variant="outline" size="sm" icon="i-lucide-radar">
              Buka Telemetri
            </UButton>
          </div>
        </form>
      </div>
    </UCard>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <UCard>
        <template #header>
          <h2 class="text-sm font-bold">Profil Saya</h2>
        </template>
        <form class="space-y-3" @submit.prevent="handleSaveProfile">
          <UAlert
            v-if="profileStatus"
            :color="profileStatus.type === 'success' ? 'success' : 'error'"
            variant="subtle"
            :description="profileStatus.text"
          />
          <UFormField label="Nama Lengkap">
            <UInput v-model="profileForm.fullName" class="w-full" />
          </UFormField>
          <UFormField label="Nomor WhatsApp">
            <UInput v-model="profileForm.phone" placeholder="0812xxxxxxxx" class="w-full" />
          </UFormField>
          <UButton type="submit" color="primary" size="sm" :loading="savingProfile">
            Simpan Profil
          </UButton>
        </form>
      </UCard>

      <UCard>
        <template #header>
          <h2 class="text-sm font-bold">Ubah Kata Sandi</h2>
        </template>
        <form class="space-y-3" @submit.prevent="handleChangePassword">
          <UAlert
            v-if="passwordStatus"
            :color="passwordStatus.type === 'success' ? 'success' : 'error'"
            variant="subtle"
            :description="passwordStatus.text"
          />
          <UFormField label="Kata Sandi Lama">
            <UInput v-model="passwordForm.oldPassword" type="password" class="w-full" />
          </UFormField>
          <UFormField label="Kata Sandi Baru">
            <UInput v-model="passwordForm.newPassword" type="password" class="w-full" />
          </UFormField>
          <UFormField label="Konfirmasi Kata Sandi Baru">
            <UInput v-model="passwordForm.confirmPassword" type="password" class="w-full" />
          </UFormField>
          <UButton type="submit" color="primary" size="sm" :loading="savingPassword">
            Perbarui Kata Sandi
          </UButton>
        </form>
      </UCard>
    </div>
  </div>
</template>
