import type { Plugin } from 'esbuild';
/**
 * alias plugin
 * @description
 * config example:
 * ```
 * {
 *   '@lib': '/some/absolute/path'
 * }
 * ```
 * then `import { something } from 'thestralui/styling'` will be transformed to
 * `import { something } from '/some/absolute/path/xxx'`
 * @param {object} config
 */
export declare const esbuildAliasPlugin: (config: Record<string, string>) => Plugin;
//# sourceMappingURL=esbuildAliasPlugin.d.ts.map