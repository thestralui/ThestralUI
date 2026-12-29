import type { ThestralUIOptions } from '@thestralui/compiler/config';
import type { Compiler, RuleSetRule } from 'webpack';
import webpack from 'webpack';
export type PluginOptions = ThestralUIOptions & {
    isServer?: boolean;
    exclude?: RuleSetRule['exclude'];
    test?: RuleSetRule['test'];
    jsLoader?: any;
    disableEsbuildLoader?: boolean;
    disableModuleJSXEntry?: boolean;
    disableWatchConfig?: boolean;
    disableAliases?: boolean;
    useThestralUISVG?: boolean;
};
export declare class ThestralUIPlugin {
    options: PluginOptions;
    pluginName: string;
    constructor(options?: PluginOptions);
    /**
     * The compiled-global-CSS tier: ordinary compiled ThestralUI plus an owned
     * `outputCSS` artifact. `thestraluiWebpackPlugins` already inlined
     * `THESTRALUI_DID_OUTPUT_CSS='1'`, so this proves the artifact that replaces the
     * stripped rules exists, matches this build's config, and is in the client
     * graph. A build that cannot prove all three fails instead of shipping.
     */
    applyGlobalCSS(compiler: Compiler): void;
    /**
     * The zero-runtime half: the plugin owns the one generated CSS artifact, runs
     * each declared island as a separate full-runtime compilation, and proves the
     * emitted client graph carries no forbidden ThestralUI module.
     */
    applyZeroRuntime(compiler: Compiler): void;
    resolveModules: (resolves: [string, string][], purpose: 'configured component' | 'webpack alias') => string[][];
    get componentsFullPaths(): string[][];
    get componentsBaseDirs(): string[];
    isInComponentModule: (fullPath: string) => boolean;
    get defaultAliases(): any;
    apply(compiler: Compiler): void;
}
/** Build the webpack plugin pair with the host's own DefinePlugin implementation. */
export declare function thestraluiWebpackPlugins({ isServer, dev, webpack: host, }: {
    isServer: boolean;
    dev: boolean;
    webpack: Pick<typeof webpack, 'DefinePlugin'>;
}, options?: PluginOptions): (webpack.DefinePlugin | ThestralUIPlugin)[];
//# sourceMappingURL=ThestralUIPlugin.d.ts.map