export default defineNuxtConfig({
  compatibilityDate: '2025-05-01',
  devtools: { enabled: true },
  telemetry: false,

  future: {
    compatibilityVersion: 4,
  },

  modules: [
    '@nuxt/ui',
    '@nuxt/eslint',
    '@vite-pwa/nuxt',
    '@vercel/speed-insights/nuxt',
    '@vercel/analytics/nuxt',
  ],

  css: ['~/assets/css/main.css'],

  typescript: {
    strict: true,
    typeCheck: false,
  },

  app: {
    head: {
      htmlAttrs: {
        lang: 'id',
      },
      title: 'SI-KEMARI — Portal Akademik & Manajemen Kelas',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'description',
          content:
            'Portal akademik multi-semester dan multi-kelas untuk jadwal kuliah, agenda tugas, kalender akademik, telemetri Mentari, dan presensi.',
        },
        { name: 'theme-color', content: '#2563eb' },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      ],
    },
  },

  runtimeConfig: {
    tursoDatabaseUrl: process.env.TURSO_DATABASE_URL || '',
    tursoAuthToken: process.env.TURSO_AUTH_TOKEN || '',
    jwtSecret: process.env.JWT_SECRET || '',
    encryptionKey: process.env.ENCRYPTION_KEY || '',
    turnstileSecretKey: process.env.TURNSTILE_SECRET_KEY || '',
    defaultAdminPassword: process.env.DEFAULT_ADMIN_PASSWORD || '',
    public: {
      turnstileSiteKey: process.env.NUXT_PUBLIC_TURNSTILE_SITE_KEY || '',
      mentariGatewayUrl:
        process.env.NUXT_PUBLIC_MENTARI_GATEWAY_URL ||
        'https://telescope.vigarp.web.id/api',
      appName: 'SI-KEMARI',
    },
  },

  pwa: {
    registerType: 'autoUpdate',
    manifest: {
      name: 'SI-KEMARI — Portal Akademik',
      short_name: 'SI-KEMARI',
      description:
        'Portal akademik multi-semester dan multi-kelas, telemetri LMS Mentari, dan presensi kelas.',
      theme_color: '#2563eb',
      background_color: '#f5f7fa',
      display: 'standalone',
      lang: 'id',
      start_url: '/',
      scope: '/',
      icons: [
        {
          src: '/pwa-192x192.png',
          sizes: '192x192',
          type: 'image/png',
        },
        {
          src: '/pwa-512x512.png',
          sizes: '512x512',
          type: 'image/png',
        },
        {
          src: '/pwa-512x512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable',
        },
      ],
    },
    workbox: {
      navigateFallback: '/',
      globPatterns: ['**/*.{js,css,html,png,svg,ico,woff2}'],
      runtimeCaching: [
        {
          urlPattern: /\/api\/(schedule|presensi|calendar|agenda)/,
          handler: 'NetworkFirst',
          options: {
            cacheName: 'sikemari-api-cache',
            expiration: {
              maxEntries: 50,
              maxAgeSeconds: 60 * 60 * 24,
            },
            cacheableResponse: {
              statuses: [0, 200],
            },
          },
        },
      ],
    },
    devOptions: {
      enabled: false,
      suppressWarnings: true,
    },
  },
})
