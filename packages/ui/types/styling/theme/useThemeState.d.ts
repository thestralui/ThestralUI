import { type MutableRefObject, type CSSProperties, type ReactElement } from 'react';
import type { ThestralUIInternalConfig, ThemeScope, ThemeState, UseThemeWithStateProps } from '../types/types.js';
export { forceUpdateThemes } from './themeRegistry.js';
type ID = string;
export declare const isThemeDeoptimized: (state?: ThemeState) => boolean;
export declare const ThemeStateContext: import("react").Context<string | ThemeScope | ThemeState>;
export declare function getThemeStateContext(): typeof ThemeStateContext;
export declare const NativeRenderTheme: import("react").Context<{
    snapshot?: ThemeState;
} | null>;
type WebThemeScope = ThemeScope & {
    subscribe?: (notify: () => void) => () => void;
};
export declare function getThemeProviderScope(value: ID | ThemeState | ThemeScope): WebThemeScope | undefined;
export declare function getThemeDebugProps(themeState: ThemeState, props: UseThemeWithStateProps): {
    templates: Record<"code" | "div", ReactElement<{
        style?: CSSProperties;
    }, string | import("react").JSXElementConstructor<any>>>;
    id: string;
    disabled: boolean;
    snapshot: {
        name: string;
        'color-1': any;
        parentId: string | undefined;
        isNew: boolean | undefined;
        themeProps: {
            name: string | null | undefined;
        };
        parentState: {
            name: string | undefined;
            isNew: boolean | undefined;
        };
    };
};
export declare const useThemeState: (props: UseThemeWithStateProps, isRoot: boolean | undefined, keys: MutableRefObject<Set<string> | null>, schemeKeys?: MutableRefObject<Set<string> | null>, cascadeOnChange?: boolean, optimizeForFirstRender?: boolean) => ThemeState;
export declare function getNewThemeName(parentName: string | undefined, props: UseThemeWithStateProps, forceUpdate?: boolean, themes?: ThestralUIInternalConfig['themes']): string | null;
export declare const getThemeNameCacheSize: () => number;
//# sourceMappingURL=useThemeState.d.ts.map