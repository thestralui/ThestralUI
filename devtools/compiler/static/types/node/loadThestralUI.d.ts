import type { CLIResolvedOptions, CLIUserOptions, ThestralUIOptions } from '@thestralui/types';
import { type ThestralUIProjectInfo } from './bundleConfig.js';
export declare function loadThestralUI(propsIn: Partial<ThestralUIOptions>, rebuild?: boolean): Promise<ThestralUIProjectInfo | null>;
export type EvaluatedThestralUIModule = {
    moduleName: string;
    module: Record<string, unknown>;
};
export type EvaluatedThestralUIProject = {
    config: Record<string, unknown>;
    components: EvaluatedThestralUIModule[];
    /**
     * Every file the host's module runner evaluated to produce this config and
     * these components, node_modules included. The compile cache stamp is hashed
     * from their bytes, so an incomplete list is worse than none: omit it and the
     * project simply gets no cache.
     */
    stampSources?: string[];
};
/**
 * Load a ThestralUI project from modules evaluated by the host bundler.
 *
 * Bundler adapters with a module runner use this boundary so aliases, package
 * conditions, and user plugins are identical between application and compiler
 * evaluation. Adapters without a module runner continue to use loadThestralUI().
 */
export declare function loadThestralUIFromModules(propsIn: Partial<ThestralUIOptions>, evaluated: EvaluatedThestralUIProject): Promise<ThestralUIProjectInfo>;
export declare const generateThemesAndLog: (options: ThestralUIOptions, force?: boolean) => Promise<void>;
export declare function getThestralUIBuildConfigDependencies(options: ThestralUIOptions): readonly string[];
export type EvaluatedBuildConfigModule = {
    /** the module's exports, default included */
    exports: Record<string, unknown>;
    /** every file the evaluation read, absolute or relative to the project root */
    dependencies: string[];
};
/**
 * Evaluate thestralui.build.ts. A host with its own module runner passes one of
 * these instead, so the build file goes through the same resolution as the rest
 * of the app and no second toolchain has to be running.
 */
export type BuildConfigLoader = (absolutePath: string, root: string) => Promise<EvaluatedBuildConfigModule>;
/**
 * Load thestralui.build.ts and its relative imports as one Node module.
 */
export declare function loadThestralUIBuildConfigAsync(thestraluiOptions: Partial<ThestralUIOptions> | undefined, loadBuildConfigModule?: BuildConfigLoader): Promise<ThestralUIOptions>;
/**
 * @deprecated Use loadThestralUIBuildConfigAsync instead to avoid EPIPE errors
 */
export declare function loadThestralUIBuildConfigSync(thestraluiOptions: Partial<ThestralUIOptions> | undefined): ThestralUIOptions;
export declare function loadThestralUISync({ forceExports, cacheKey, ...propsIn }: Partial<ThestralUIOptions> & {
    forceExports?: boolean;
    cacheKey?: string;
}): ThestralUIProjectInfo;
export declare function getOptions({ root, tsconfigPath, thestraluiOptions, host, debug, }?: Partial<CLIUserOptions>): Promise<CLIResolvedOptions>;
export { resolveWebOrNativeSpecificEntry } from './resolvePlatformEntry.js';
export type { ThestralUIProjectInfo };
export declare function esbuildWatchFiles(entry: string, onChanged: () => void): Promise<() => void>;
//# sourceMappingURL=loadThestralUI.d.ts.map