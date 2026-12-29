import type { PlatformDriver } from '@thestralui/contracts/input/pointer';
export { useIsomorphicLayoutEffect } from './layout-effect.js';
export declare let platformMatches: (name: string) => boolean;
export declare let getPlatformDriver: () => PlatformDriver | null;
export declare let isAndroid: boolean;
export declare let isClient: boolean;
export declare let isIos: boolean;
export declare let isNativeDesktop: boolean;
export declare let isServer: boolean;
export declare let isTouchable: boolean;
export declare let isWeb: boolean;
export declare let supportsDynamicColorIOS: boolean;
export declare let isTV: boolean;
export declare let normalizeColor: (color?: string | null, opacity?: number) => string | undefined;
export declare function bindRuntimeEnvironment(host: {
    normalizeColor: typeof normalizeColor;
    platformMatches: typeof platformMatches;
    getPlatformDriver: typeof getPlatformDriver;
    isAndroid: typeof isAndroid;
    isClient: typeof isClient;
    isIos: typeof isIos;
    isNativeDesktop: typeof isNativeDesktop;
    isServer: typeof isServer;
    isTouchable: typeof isTouchable;
    isWeb: typeof isWeb;
    supportsDynamicColorIOS: typeof supportsDynamicColorIOS;
    isTV: typeof isTV;
}): void;
//# sourceMappingURL=environment.d.ts.map