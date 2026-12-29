<script setup lang="ts">
const emit = defineEmits<{
  verified: [token: string]
  expired: []
}>()

const config = useRuntimeConfig()
const siteKey = computed(() => config.public.turnstileSiteKey)
const containerRef = ref<HTMLElement | null>(null)
let widgetId: string | null = null

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string
      callback: (token: string) => void
      'expired-callback': () => void
    },
  ) => string
  remove: (id: string) => void
}

function getTurnstile(): TurnstileApi | undefined {
  return (window as unknown as { turnstile?: TurnstileApi }).turnstile
}

function loadScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (getTurnstile()) {
      resolve()
      return
    }
    const existing = document.querySelector<HTMLScriptElement>('script[data-turnstile-script]')
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new Error('Turnstile gagal dimuat.')), {
        once: true,
      })
      return
    }
    const script = document.createElement('script')
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.async = true
    script.defer = true
    script.dataset.turnstileScript = 'true'
    script.addEventListener('load', () => resolve(), { once: true })
    script.addEventListener('error', () => reject(new Error('Turnstile gagal dimuat.')), {
      once: true,
    })
    document.head.appendChild(script)
  })
}

onMounted(async () => {
  if (!siteKey.value || !containerRef.value) return
  try {
    await loadScript()
    const api = getTurnstile()
    if (api && containerRef.value) {
      widgetId = api.render(containerRef.value, {
        sitekey: siteKey.value,
        callback: (token: string) => emit('verified', token),
        'expired-callback': () => emit('expired'),
      })
    }
  } catch {
    emit('expired')
  }
})

onBeforeUnmount(() => {
  const api = getTurnstile()
  if (api && widgetId) {
    api.remove(widgetId)
  }
})
</script>

<template>
  <div v-if="siteKey" ref="containerRef" class="flex justify-center" />
</template>
