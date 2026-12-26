import { type StaticConfig, type ThestralUIInternalConfig } from '@thestralui/web';
import esbuild from 'esbuild';
import type { ThestralUIOptions } from '../types.js';
type NameToPaths = {
    [key: string]: Set<string>;
};
export type LoadedComponents = {
    moduleName: string;
    nameToInfo: Record<string, {
        staticConfig: StaticConfig;
        displayName?: string;
    }>;
};
export type ThestralUIProjectInfo = {
    components?: LoadedComponents[];
    thestraluiConfig?: ThestralUIInternalConfig | null;
    nameToPaths?: NameToPaths;
    cached?: boolean;
    dependencies?: string[];
    /**
     * The files whose bytes determine every compiler input this project produced:
     * the evaluated config and each component's static config. The compile cache
     * stamp is hashed from them, so they must be complete - a project that cannot
     * name them gets no stamp and no cache rather than a stamp that misses a
     * config change.
     */
    stampSources?: string[];
};
export declare const esbuildOptions: {
    define: {
        __DEV__: string;
    };
    target: string;
    format: "cjs";
    jsx: "automatic";
    platform: "node";
};
export declare const esbuildOptionsWithPlugins: {
    define: {
        __DEV__: string;
    };
    target: string;
    format: "cjs";
    jsx: "automatic";
    platform: "node";
    plugins: esbuild.Plugin[];
};
export type BundledConfig = {
    components: LoadedComponents[];
    nameToPaths: NameToPaths;
    thestraluiConfig: ThestralUIInternalConfig;
    dependencies?: string[];
    stampSources?: string[];
};
export declare function hasBundledConfigChanged(): boolean;
export declare const getLoadedConfig: () => ThestralUIInternalConfig | null;
export declare const setLoadedConfig: (config: ThestralUIInternalConfig) => void;
export declare function getBundledConfig(props: ThestralUIOptions, rebuild?: boolean): Promise<BundledConfig>;
export declare function bundleConfig(props: ThestralUIOptions, rebuild?: boolean): Promise<BundledConfig>;
export declare function writeThestralUICSS(outputCSS: string, config: ThestralUIInternalConfig): Promise<void>;
export declare function loadComponents(props: ThestralUIOptions, forceExports?: boolean): Promise<LoadedComponents[]>;
/**
 * Evaluate one host-resolved module under the platform's static-evaluation
 * hooks, the way configured `components` load, and return its exports. The
 * compiler frontend uses this for component discovery when no module runner is
 * available (the Vite native environment plans for Metro).
 */
export declare function evaluateComponentModule(props: ThestralUIOptions, id: string): Promise<Record<string, unknown>>;
export declare function loadComponentsSync(props: ThestralUIOptions, forceExports?: boolean): LoadedComponents[];
export declare function loadComponentsInner(props: ThestralUIOptions, forceExports?: boolean): Promise<LoadedComponents[]>;
export declare function loadComponentsInnerSync(props: ThestralUIOptions, forceExports?: boolean): LoadedComponents[];
export declare function getComponentStaticConfigByName(name: string, exported: any): Record<string, {
    staticConfig: StaticConfig;
    displayName?: string;
}>;
export {};
//# sourceMappingURL=bundleConfig.d.ts.map