<script setup lang="ts">
useHead({
  title: 'Masuk — SI-KEMARI',
})

const route = useRoute()
const { login, isAdmin } = useAuth()

const form = reactive({
  username: '',
  password: '',
})
const autocompleteAttr = {
  username: 'username',
  password: 'current-password',
} as const
const turnstileToken = ref('')
const submitting = ref(false)
const errorMessage = ref('')

function resolveRedirect(roleIsAdmin: boolean): string {
  const target = typeof route.query.redirect === 'string' ? route.query.redirect : ''
  if (target.startsWith('/') && !target.startsWith('//')) {
    return target
  }
  return roleIsAdmin ? '/pengurus' : '/mahasiswa'
}

async function handleSubmit(): Promise<void> {
  errorMessage.value = ''
  if (!form.username.trim() || !form.password) {
    errorMessage.value = 'Username/NIM dan kata sandi wajib diisi.'
    return
  }

  submitting.value = true
  try {
    const result = await login(
      form.username.trim(),
      form.password,
      turnstileToken.value || undefined,
    )
    if (!result.ok) {
      errorMessage.value = result.message
      return
    }
    await navigateTo(resolveRedirect(isAdmin.value))
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="max-w-md mx-auto py-8 sm:py-12">
    <UCard>
      <template #header>
        <div class="space-y-1 text-center">
          <h1 class="text-xl font-bold tracking-tight">
            Masuk ke SI-KEMARI
          </h1>
          <p class="text-xs text-slate-600 dark:text-slate-400">
            Gunakan NIM mahasiswa (sandi bawaan: NIM) atau akun pengurus.
          </p>
        </div>
      </template>

      <form class="space-y-4" @submit.prevent="handleSubmit">
        <UAlert
          v-if="errorMessage"
          color="error"
          variant="subtle"
          :description="errorMessage"
          icon="i-lucide-alert-circle"
        />

        <UFormField label="Username / NIM" name="username" required>
          <UInput
            v-model="form.username"
            type="text"
            placeholder="Contoh: 251011700310 atau admin"
            :autocomplete="autocompleteAttr.username"
            class="w-full"
          />
        </UFormField>

        <UFormField label="Kata Sandi" name="password" required>
          <UInput
            v-model="form.password"
            type="password"
            placeholder="Masukkan kata sandi"
            :autocomplete="autocompleteAttr.password"
            class="w-full"
          />
        </UFormField>

        <CommonTurnstileWidget
          @verified="(token) => (turnstileToken = token)"
          @expired="() => (turnstileToken = '')"
        />

        <UButton
          type="submit"
          color="primary"
          block
          :loading="submitting"
        >
          Masuk
        </UButton>
      </form>
    </UCard>
  </div>
</template>
