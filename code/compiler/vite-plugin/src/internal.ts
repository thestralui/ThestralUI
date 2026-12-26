/**
 * Compatibility entry for integrations that used the original private path.
 * New integrations can use createThestralUIPlugins from the package root.
 */
export { createThestralUIPlugins } from './plugin'
export type {
  ThestralUIInternalPluginOptions,
  ThestralUIVitePluginOptions,
} from './plugin'
export type { ViteThestralUILoader } from './loadThestralUI'
