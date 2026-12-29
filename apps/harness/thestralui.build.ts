import type { ThestralUIBuildOptions } from '@thestralui/compiler/config'

export default {
  components: ['thestralui'],
  config: './src/thestralui.config.ts',
  experimental: {
    nativeFastPath: process.env.THESTRALUI_NATIVE_FAST_PATH === '1',
  },
} satisfies ThestralUIBuildOptions
