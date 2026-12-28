import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { defineConfig, type ViteUserConfig } from 'vitest/config'

const packageRoot = fileURLToPath(new URL('.', import.meta.url))

const config: ViteUserConfig = defineConfig({
  resolve: {
    alias: {
      '@thestralui/compiler-core': resolve(packageRoot, '../compiler-core/src/index.ts'),
    },
  },
  test: {
    environment: 'node',
    include: [resolve(packageRoot, 'test/**/*.test.ts')],
    // the first run babel-compiles fixtures from cold caches; the 5s default flakes
    testTimeout: 120_000,
    hookTimeout: 120_000,
  },
})

export default config
