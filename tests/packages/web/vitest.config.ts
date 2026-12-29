import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  root: resolve(import.meta.dirname, '../../..'),
  test: {
    globals: true,
    environment: 'node',
    include: [
      'tests/packages/web/src/**/*.{test,spec}.{ts,tsx}',
      'packages/thestralui/src/setup/styling/**/*.{test,spec}.{ts,tsx}',
    ],
    typecheck: {
      enabled: true,
      include: ['tests/packages/web/src/**/*.test-d.ts'],
      tsconfig: './tests/packages/web/tsconfig.test.json',
    },
  },
})
