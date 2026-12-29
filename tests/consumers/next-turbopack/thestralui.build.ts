import type { ThestralUIBuildOptions } from '@thestralui/compiler/config'

export default {
  components: ['thestralui/styling'],
  config: './thestralui.config.ts',
  outputCSS: './public/thestralui.generated.css',
} satisfies ThestralUIBuildOptions
