import type { ThestralUIBuildOptions } from '@thestralui/compiler/config'

export default {
  components: ['thestralui', '@my/ui'],
  config: './thestralui.config.ts',
} satisfies ThestralUIBuildOptions
