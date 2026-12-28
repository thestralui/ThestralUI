import type { ThestralUIBuildOptions } from '@thestralui/core'

export default {
  components: ['@thestralui/core'],
  config: './thestralui.config.ts',
  outputCSS: './public/thestralui.generated.css',
} satisfies ThestralUIBuildOptions
