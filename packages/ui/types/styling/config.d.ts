import type { AnimationDriver, GenericThestralUISettings, ThestralUIInternalConfig, Token, Tokens, TokensParsed } from './types/types.js';
export type StyleCompat = 'legacy' | 'react-native' | 'web';
export declare const runtime: () => import("../runtime/runtime.js").Runtime<ThestralUIInternalConfig> & {
    dispose(): void;
};
export declare const getConfigMaybe: () => ThestralUIInternalConfig | null;
export declare const getSetting: <Key extends keyof GenericThestralUISettings>(key: Key) => GenericThestralUISettings[Key];
export declare function getStyleCompat(): StyleCompat;
export declare const setConfig: (next: ThestralUIInternalConfig) => void;
export declare const setConfigFont: (name: string, font: any, fontParsed: any) => void;
export declare const getConfig: () => ThestralUIInternalConfig;
export declare function setTokens(next: TokensParsed): void;
export declare const getTokens: () => TokensParsed;
export declare const getTokenObject: (value: Token, group?: keyof Tokens) => import("@thestralui/core/style/config/schema").Variable<any>;
export declare const getToken: (value: Token, group?: keyof Tokens, useVariable?: boolean) => any;
export declare const getTokenValue: (value: Token | 'unset' | 'auto', group?: keyof Tokens) => any;
/**
 * Note: this is the same as `getTokens`
 */
export declare const useTokens: typeof getTokens;
export declare const getThemes: () => ThestralUIInternalConfig['themes'];
export declare const updateConfig: (key: string, value: any) => void;
export declare const getFont: (name: string) => import("@thestralui/core/style/config/schema").GenericFont;
type DevConfig = {
    visualizer?: boolean | {
        key?: string;
        delay?: number;
    };
};
export declare let devConfig: DevConfig | undefined;
export declare function setupDev(conf: DevConfig): void;
/**
 * Dynamically load an animation driver at runtime.
 * Useful for lazy loading heavier animation drivers after initial page load.
 *
 * @example
 * ```tsx
 * // import loadAnimationDriver from thestralui
 * // import createAnimations from your preferred driver (e.g. animations-reanimated)
 *
 * const driver = createAnimations({ bouncy: { type: 'spring', damping: 10 } })
 * loadAnimationDriver('spring', driver)
 * ```
 */
export declare function loadAnimationDriver(name: string, driver: AnimationDriver): void;
export {};
//# sourceMappingURL=config.d.ts.map