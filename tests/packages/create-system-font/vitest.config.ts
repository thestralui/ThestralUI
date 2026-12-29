import { resolve } from 'node:path'
import type { ViteUserConfigExport } from 'vitest/config'
import { defineConfig } from 'vitest/config'

const config: ViteUserConfigExport = defineConfig({
  resolve: {
    alias: {
      '@thestralui/core/typography/create-family': resolve(__dirname, './tests/coreMock'),
    },
  },
})

export default config
