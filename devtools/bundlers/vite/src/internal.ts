/**
 * Compatibility entry for integrations that used the original private path.
 * New integrations can use createThestralUIPlugins from the package root.
 */
export { createThestralUIPlugins } from './plugin'
export { loadAuditDesignSystem } from './tailwind/audit'
export type {
  ThestralUIInternalPluginOptions,
  ThestralUIVitePluginOptions,
} from './plugin'
export type { ViteThestralUILoader } from './loadThestralUI'

export {
  createTailwindScannerState,
  isThestralUICoreResetCSS,
  TAILWIND_RESOLVED_ID,
  TAILWIND_VIRTUAL_ID,
  updateTailwindForWatchChange,
} from './tailwind/state'
