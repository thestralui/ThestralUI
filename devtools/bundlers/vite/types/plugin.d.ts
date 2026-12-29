import type { ThestralUIOptions } from '@thestralui/compiler';
import type { Plugin, PluginOption } from 'vite';
import type { ViteThestralUILoader } from './loadThestralUI.js';
import { type ZeroIslandBuildContext } from './zeroRuntime.js';
type AliasOptions = {
    /** use @thestralui/web/react-native-compat/index, 'without-animated' for smaller bundle */
    rnwLite?: boolean | 'without-animated';
    /** alias both React Native SVG spellings to @thestralui/web/svg */
    svg?: boolean;
};
type AliasEntry = {
    find: string | RegExp;
    replacement: string;
};
/**
 * returns vite-compatible aliases for thestralui
 * use this when you need control over alias ordering in your config
 */
export declare function thestraluiAliases(options?: AliasOptions): AliasEntry[];
export declare function thestraluiNativePlugin(thestraluiOptionsIn?: ThestralUIOptions): Plugin;
export type ThestralUIVitePluginOptions = ThestralUIOptions & {
    disableResolveConfig?: boolean;
};
export type ThestralUIInternalPluginOptions = ThestralUIVitePluginOptions & {
    /**
     * Wraps compiler-extracted ThestralUI CSS before it is served.
     * `@thestralui/vite-plugin/tailwind` uses it to put those rules in `@layer thestralui`, which is
     * what orders them against official Tailwind's `theme`/`utilities` layers.
     */
    wrapExtractedCSS?: (css: string) => string;
    /**
     * Set by the zero-runtime controller when this invocation is an island child
     * build. The island keeps the full runtime and contributes its compiler atomic
     * CSS to the parent's single artifact instead of injecting its own.
     */
    zeroIslandBuild?: ZeroIslandBuildContext;
};
/**
 * The base ThestralUI Vite plugins plus the one config loader they evaluate through.
 *
 * `@thestralui/vite-plugin/tailwind` wraps this: it reuses the returned loader for its own
 * scanner plugin, so the ThestralUI config is evaluated exactly once for both.
 */
export declare function createThestralUIPlugins({ disableResolveConfig, wrapExtractedCSS, zeroIslandBuild, ...thestraluiOptionsIn }?: ThestralUIInternalPluginOptions): {
    plugins: PluginOption[];
    loader: ViteThestralUILoader;
};
export declare function thestraluiPlugin(options?: ThestralUIVitePluginOptions): PluginOption;
export {};
//# sourceMappingURL=plugin.d.ts.map