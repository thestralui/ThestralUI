import { defineConfig } from 'vitest/config'

export default defineConfig({
  define: {
    'process.env.THESTRALUI_TARGET': JSON.stringify('web'),
  },
  resolve: {
    alias: {
      'react-native': '@thestralui/web/react-native-compat/index',
    },
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['src/__tests__/**/*.test.ts', 'src/__tests__/**/*.web.test.tsx'],
    typecheck: {
      enabled: true,
      include: ['src/**/*.test-d.ts', 'src/**/*.test-d.tsx'],
      tsconfig: './tsconfig.test.json',
    },
  },
})
