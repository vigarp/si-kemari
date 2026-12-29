import type { ApiSuccess } from '#shared/types/api'
import type { UserMembership, UserProfile } from '#shared/types/domain'

interface AuthPayload {
  user: UserProfile
  memberships: UserMembership[]
}

function getErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object') {
    const record = err as { statusMessage?: string; data?: { statusMessage?: string; message?: string }; message?: string }
    return record.data?.statusMessage ?? record.data?.message ?? record.statusMessage ?? record.message ?? fallback
  }
  return fallback
}

export function useAuth() {
  const user = useState<UserProfile | null>('auth:user', () => null)
  const memberships = useState<UserMembership[]>('auth:memberships', () => [])
  const initialized = useState<boolean>('auth:initialized', () => false)

  const isAuthenticated = computed(() => Boolean(user.value))
  const isSuperAdmin = computed(() => user.value?.role === 'superadmin')
  const isAdmin = computed(
    () =>
      user.value?.role === 'superadmin' ||
      user.value?.role === 'pengurus' ||
      memberships.value.some((m) => m.memberRole === 'pengurus'),
  )

  async function fetchMe(force = false): Promise<UserProfile | null> {
    if (initialized.value && !force) return user.value
    try {
      const headers = import.meta.server ? useRequestHeaders(['cookie']) : undefined
      const res = await $fetch<ApiSuccess<AuthPayload>>('/api/auth/me', { headers })
      user.value = res.data.user
      memberships.value = res.data.memberships
    } catch {
      user.value = null
      memberships.value = []
    } finally {
      initialized.value = true
    }
    return user.value
  }

  async function login(
    username: string,
    password: string,
    turnstileToken?: string,
  ): Promise<{ ok: true; user: UserProfile } | { ok: false; message: string }> {
    try {
      const res = await $fetch<ApiSuccess<AuthPayload>>('/api/auth/login', {
        method: 'POST',
        body: { username, password, turnstileToken },
      })
      user.value = res.data.user
      memberships.value = res.data.memberships
      initialized.value = true
      return { ok: true, user: res.data.user }
    } catch (err) {
      return { ok: false, message: getErrorMessage(err, 'Gagal masuk ke sistem.') }
    }
  }

  async function logout(): Promise<void> {
    try {
      await $fetch('/api/auth/logout', { method: 'POST' })
    } finally {
      user.value = null
      memberships.value = []
      initialized.value = true
    }
  }

  async function changePassword(
    oldPassword: string,
    newPassword: string,
  ): Promise<{ ok: true } | { ok: false; message: string }> {
    try {
      await $fetch('/api/auth/change-password', {
        method: 'POST',
        body: { oldPassword, newPassword },
      })
      return { ok: true }
    } catch (err) {
      return { ok: false, message: getErrorMessage(err, 'Gagal memperbarui kata sandi.') }
    }
  }

  async function updateProfile(patch: {
    fullName?: string
    phone?: string | null
  }): Promise<{ ok: true; user: UserProfile } | { ok: false; message: string }> {
    try {
      const res = await $fetch<ApiSuccess<UserProfile>>('/api/auth/profile', {
        method: 'PATCH',
        body: patch,
      })
      user.value = res.data
      return { ok: true, user: res.data }
    } catch (err) {
      return { ok: false, message: getErrorMessage(err, 'Gagal memperbarui profil.') }
    }
  }

  return {
    user,
    memberships,
    initialized,
    isAuthenticated,
    isAdmin,
    isSuperAdmin,
    fetchMe,
    login,
    logout,
    changePassword,
    updateProfile,
  }
}
