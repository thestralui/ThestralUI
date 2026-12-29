import type { ThestralUIBuildOptions } from '@thestralui/compiler/config'

/**
 * `THESTRALUI_ZERO_ISLANDS=0` builds the same app with no declared island, which
 * is the base receipt each integration has to pass before it is listed as
 * supporting zero-runtime at all. Island support is a separate qualification.
 */
const withIslands = process.env.THESTRALUI_ZERO_ISLANDS !== '0'

export default {
  components: ['thestralui'],
  config: './thestralui.config.ts',
  outputCSS: './.thestralui/zero/thestralui-zero.css',
  experimental: {
    zeroRuntime: withIslands ? { islands: ['src/islands/DetailsIsland.tsx'] } : true,
  },
} satisfies ThestralUIBuildOptions
