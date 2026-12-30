import Static from '@thestralui/compiler';
import type { ThestralUIProjectInfo } from '@thestralui/compiler';
import type { ThestralUIOptions } from '@thestralui/compiler/config';
import { type RunnableDevEnvironment } from 'vite';
export declare const THESTRALUI_EVALUATION_ENVIRONMENT = "thestralui";
/**
 * Evaluate thestralui.build.ts through Vite instead of esbuild.
 *
 * The esbuild path spawns a long-lived service process, and that process does
 * not survive a Vite dev server restart: the next `thestraluiPlugin()` call, which
 * happens while Vite is rebuilding its config, hits `write EPIPE` and takes the
 * restart down with it. Vite is already running here and already evaluates
 * thestralui.config.ts and every component package through its own module runner,
 * so the build file has no reason to need a second toolchain.
 *
 * `runnerImport` forces `configFile: false`, so loading the build file from
 * inside a plugin that the config file itself creates cannot recurse. Bare
 * imports stay external, matching esbuild's `packages: 'external'`, and the
 * returned dependency list replaces the metafile's inputs for watching.
 */
export declare const viteBuildConfigLoader: Static.BuildConfigLoader;
type ResolvedEvaluationModule = {
    moduleName: string;
    id: string;
    module: Record<string, unknown>;
};
type EvaluatedProjectModules = {
    config: ResolvedEvaluationModule;
    components: ResolvedEvaluationModule[];
};
export type ViteThestralUILoader = {
    getEnvironment(): RunnableDevEnvironment | null;
    getGeneration(): number;
    getLoadPromise(): Promise<ThestralUIOptions> | null;
    getThestralUIOptions(): ThestralUIOptions | null;
    getThestralUIConfig(): Promise<ThestralUIProjectInfo['thestraluiConfig']>;
    getCompilerProject(): Promise<Static.CompilerProject>;
    getEvaluationDependencies(): string[];
    isEvaluationDependency(id: string): boolean;
    evaluateProjectModules(options: ThestralUIOptions): Promise<EvaluatedProjectModules>;
    /**
     * Evaluate one host-resolved module in the evaluation environment for the
     * compiler's component discovery. Null when the environment is not ready or
     * the module cannot run in node; the compiler then leaves its elements alone.
     */
    evaluateModule(id: string): Promise<Record<string, unknown> | null>;
    loadThestralUIBuildConfig(): Promise<ThestralUIOptions>;
    setEnvironment(next: RunnableDevEnvironment, options?: {
        owned?: boolean;
    }): void;
    invalidate(file?: string): void;
    ensureFullConfigLoaded(): Promise<string[]>;
    cleanup(): Promise<void>;
};
export declare function createViteThestralUILoader(optionsIn?: Partial<ThestralUIOptions>): ViteThestralUILoader;
export {};
//# sourceMappingURL=loadThestralUI.d.ts.map