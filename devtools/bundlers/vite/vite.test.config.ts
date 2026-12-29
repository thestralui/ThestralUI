import path from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      '@thestralui/compiler/core': path.resolve(__dirname, '../../compiler/src/index.ts'),
      '@thestralui/compiler': path.resolve(
        __dirname,
        '../../compiler/src/static/index.ts'
      ),
    },
  },
  test: {
    environment: 'node',
    include: [path.resolve(__dirname, 'test/**/*.test.ts')],
    testTimeout: 120_000,
    hookTimeout: 120_000,
  },
})
