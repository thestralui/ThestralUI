import type { PluginOptions as LoaderPluginOptions } from 'thestralui-loader';
export type WithThestralUIProps = LoaderPluginOptions & {
    appDir?: boolean;
    enableLegacyFontSupport?: boolean;
    includeCSSTest?: RegExp | ((path: string) => boolean);
    /**
     * By default, we configure webpack to pass anything inside your root or design system
     * to the ThestralUI loader. If you are importing files from an external package, use this
     **/
    shouldExtract?: (path: string, projectRoot: string) => boolean | undefined;
    /**
     * *Advaned* Config to avoid resolving files on the server.
     */
    shouldExcludeFromServer?: (props: {
        context: string;
        request: string;
        fullPath: string;
    }) => boolean | string | undefined;
    disableThemesBundleOptimize?: boolean;
};
/**
 * @deprecated Webpack-only compatibility adapter. For Next.js with Turbopack,
 * run `thestralui build --target web <source> -- next dev` or `next build`.
 */
export declare const withThestralUI: (thestraluiOptionsIn?: WithThestralUIProps) => (nextConfig?: any) => any;
//# sourceMappingURL=withThestralUI.d.ts.map