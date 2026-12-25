import { type MutableRefObject } from 'react';
import type { ThestralUIInternalConfig, ThemeScope, ThemeState, UseThemeWithStateProps } from '../types.js';
export { forceUpdateThemes } from './themeRegistry.js';
type ID = string;
export declare const isThemeDeoptimized: (state?: ThemeState) => boolean;
export declare const ThemeStateContext: import("react").Context<string | ThemeScope | ThemeState>;
export declare const NativeRenderTheme: import("react").Context<{
    snapshot?: ThemeState;
} | null>;
type WebThemeScope = ThemeScope & {
    subscribe?: (notify: () => void) => () => void;
};
export declare function getThemeProviderScope(value: ID | ThemeState | ThemeScope): WebThemeScope | undefined;
export declare const getThemeState: (id: ID) => ThemeState | undefined;
export declare const useThemeState: (props: UseThemeWithStateProps, isRoot: boolean | undefined, keys: MutableRefObject<Set<string> | null>, schemeKeys?: MutableRefObject<Set<string> | null>, cascadeOnChange?: boolean, optimizeForFirstRender?: boolean) => ThemeState;
export declare function getNewThemeName(parentName: string | undefined, props: UseThemeWithStateProps, forceUpdate?: boolean, themes?: ThestralUIInternalConfig['themes']): string | null;
export declare const getThemeNameCacheSize: () => number;
export declare function resolveThemeName(parentName: string, name: string | undefined, themes: Record<string, any>, forceUpdate?: boolean): string | null;
//# sourceMappingURL=useThemeState.d.ts.map