import type { ThestralUIBuildOptions } from '@thestralui/compiler/config'

const disableExtraction =
  process.env.NODE_ENV === 'development' &&
  (process.env.DISABLE_EXTRACTION ? JSON.parse(process.env.DISABLE_EXTRACTION) : true)

export default {
  config: './thestralui.config.ts',
  components: ['thestralui'],
  outputCSS: './public/thestralui.generated.css',
  importsWhitelist: ['constants.js', 'colors.js'],
  disableExtraction,
  excludeReactNativeWebExports: [
    'Switch',
    'ProgressBar',
    'Picker',
    'CheckBox',
    'Touchable',
    'Modal',
  ],
} satisfies ThestralUIBuildOptions
