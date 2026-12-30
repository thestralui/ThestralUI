import type { IslandThemeBridge, ThestralUIOptions, ZeroCSSArtifact, ZeroGraphReceipt, ZeroIsland, ZeroRuntimeResolved, ZeroViolationSite } from '@thestralui/compiler';
import type { createThestralUIPlugins } from './plugin.js';
/**
 * Vite's half of the zero-runtime mode.
 *
 * The plugin owns the one generated CSS artifact, runs each declared island as a
 * separate full-runtime child build, and proves the emitted zero graph contains
 * no forbidden ThestralUI module before it lets the build succeed.
 */
export declare const ZERO_CSS_FILENAME = "thestralui-zero.css";
export declare const ZERO_ISLAND_DIRNAME = "thestralui-islands";
export declare function findDevIslandFile(bundles: {
    file: string;
}[], requestName: string): string | undefined;
export interface ZeroIslandBuildContext {
    islandId: string;
    artifact: ZeroCSSArtifact;
}
export interface ZeroRuntimeController {
    /** The loaded build options, captured before the loader can be torn down. */
    options: ThestralUIOptions;
    resolved: ZeroRuntimeResolved;
    artifact: ZeroCSSArtifact;
    cssHref: string;
    bridges: Map<string, IslandThemeBridge[]>;
    /** Every zero-contract violation seen this build, aggregated before failing. */
    violations: ZeroViolationSite[];
    /** Modules the zero transform ran on, for the erased-export gate. */
    transformed: Set<string>;
    /** Erased exported declarator names, by declaring module. */
    erasedExports: Map<string, string[]>;
    loaderIds: Map<string, string>;
    islandModuleIds: Map<string, string>;
    isEnforcing: boolean;
}
/**
 * Import specifiers may or may not carry an extension, so both sides of the
 * island lookup are compared without one.
 */
export declare const zeroModuleKey: (value: string) => string;
export declare function createZeroRuntimeController(options: ThestralUIOptions, root: string, base: string): Promise<ZeroRuntimeController | null>;
/**
 * Builds one island as a separate bundler invocation with
 * `THESTRALUI_RUNTIME='island'`. React is externalized to the handoff the generated
 * loader publishes, so both graphs share one React instance.
 */
export declare function buildIsland(input: {
    createPlugins: typeof createThestralUIPlugins;
    island: ZeroIsland;
    controller: ZeroRuntimeController;
    root: string;
    outDir: string;
    mode: string;
}): Promise<{
    file: string;
    hash: string;
}>;
export declare function finalizeZeroCSS(controller: ZeroRuntimeController, outDir: string): {
    href: string;
    hash: string;
    bytes: number;
    gzip: number;
};
export declare function assertZeroGraph(receipt: ZeroGraphReceipt): void;
//# sourceMappingURL=zeroRuntime.d.ts.map