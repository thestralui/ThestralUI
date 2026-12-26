/**
 * The Tailwind build integration for ThestralUI.
 *
 * Applications that author with `@thestralui/tailwind` change only the plugin import:
 *
 * ```ts
 * import { thestraluiPlugin } from '@thestralui/tailwind/vite'
 * ```
 *
 * This wraps the base `@thestralui/vite-plugin` compiler plugins, reuses their one
 * ThestralUI config loader, adds `@thestralui/tailwind` to compiler component provenance,
 * and adds the official Tailwind scanner/compiler for the candidates ThestralUI's own
 * grammar does not claim. Nothing here is reachable from the `@thestralui/tailwind`
 * root: the runtime package never imports the Tailwind engine or Vite.
 */
import { type ThestralUIVitePluginOptions } from '@thestralui/vite-plugin';
import type { PluginOption } from 'vite';
export { TAILWIND_RESOLVED_ID, TAILWIND_VERSION, TAILWIND_VIRTUAL_ID } from './vite/state.js';
export declare function thestraluiPlugin(options?: ThestralUIVitePluginOptions): PluginOption;
//# sourceMappingURL=vite.d.ts.map