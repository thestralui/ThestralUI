/**
 * Compatibility entry for integrations that used the original private path.
 * New integrations can use createThestralUIPlugins from the package root.
 */
export { createThestralUIPlugins } from './plugin.js';
export { loadAuditDesignSystem } from './tailwind/audit.js';
export type { ThestralUIInternalPluginOptions, ThestralUIVitePluginOptions, } from './plugin.js';
export type { ViteThestralUILoader } from './loadThestralUI.js';
export { createTailwindScannerState, isThestralUICoreResetCSS, TAILWIND_RESOLVED_ID, TAILWIND_VIRTUAL_ID, updateTailwindForWatchChange, } from './tailwind/state.js';
//# sourceMappingURL=internal.d.ts.map