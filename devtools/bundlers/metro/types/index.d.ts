import type { ThestralUIOptions } from "@thestralui/compiler";
import { MetroCompilerFrontend } from "./frontend.js";
export type MetroThestralUIOptions = ThestralUIOptions & {
	/** Override the ignored on-disk handoff used by Metro transform workers. */
	compilerCacheRoot?: string;
	/**
	* Set by the zero-runtime island bundle request. An island is a second Metro
	* bundle with `THESTRALUI_RUNTIME='island'` and its own entry, so this invocation
	* keeps the component runtime and only contributes its CSS fragment.
	*/
	zeroIslandBuild?: string;
	/**
	* Directory the zero CSS artifact and island bundles are published from,
	* relative to the project root.
	*
	* @default 'public'
	*/
	zeroPublicDir?: string;
};
type MetroConfigInput = {
	projectRoot?: string;
	resolver?: any;
	transformer?: any;
	transformerPath?: string;
	[key: string]: any;
};
export declare function getMetroCompilerFrontend(metroConfig: MetroConfigInput): MetroCompilerFrontend | null;
/**
* Configure Metro for ThestralUI.
*
* This is now a simplified wrapper that just ensures CSS is enabled and
* loads your ThestralUI config. For CSS generation, use the CLI:
*
* 1. Create a `thestralui.build.ts` with `outputCSS` option
* 2. Run `thestralui generate` before your build
* 3. Import the generated CSS in your app's layout
*
* @example
* ```js
* // metro.config.js
* const { getDefaultConfig } = require('expo/metro-config')
* const { withThestralUI } = require('@thestralui/metro-plugin')
*
* const config = getDefaultConfig(__dirname, { isCSSEnabled: true })
* module.exports = withThestralUI(config, {
*   components: ['thestralui'],
*   config: './thestralui.config.ts',
* })
* ```
*/
export declare function withThestralUI(metroConfig: MetroConfigInput, optionsIn?: MetroThestralUIOptions): MetroConfigInput;
export { METRO_COMPILER_CACHE_VERSION, MetroCompilerCache, MetroCompilerCacheError, defaultMetroCompilerCacheRoot } from "./compilerCache.js";
export type { MetroCompilerDiagnostic } from "./diagnostics.js";
export type { MetroCompilerGeneration, MetroCompilerScanOptions, MetroCompilerUpdate } from "./frontend.js";

//# sourceMappingURL=index.d.ts.map