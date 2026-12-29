import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      '~': resolve(__dirname, './app'),
      '@': resolve(__dirname, './app'),
      '#shared': resolve(__dirname, './shared'),
      '~server': resolve(__dirname, './server'),
    },
  },
  test: {
    environment: 'happy-dom',
    globals: true,
    include: ['tests/**/*.spec.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      include: [
        'shared/**/*.ts',
        'server/utils/**/*.ts',
        'server/services/**/*.ts',
        'server/repositories/**/*.ts',
        'server/database/bootstrap.ts',
      ],
      exclude: ['shared/types/**/*.ts', '**/*.d.ts'],
      thresholds: {
        statements: 90,
        branches: 85,
        functions: 90,
        lines: 90,
      },
    },
  },
})
