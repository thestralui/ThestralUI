import { type MutableRefObject } from 'react';
import type { ThemeParsed, ThemeState, UseThemeWithStateProps } from '../types/types.js';
import { type ThemeProxied } from './getThemeProxied.js';
export declare const useTheme: () => ThemeProxied;
export type ThemeWithState = [ThemeParsed, ThemeState];
/**
 * Adds the public theme value wrapper and tracks update keys in updates mode.
 */
export declare const useThemeWithState: (props: UseThemeWithStateProps, isRoot?: boolean, forThemeView?: boolean) => ThemeWithState;
/** Subscribe to the scope without constructing token getters for a raw palette consumer. */
export declare function useRawThemeState(props: UseThemeWithStateProps, isRoot?: boolean, keys?: MutableRefObject<Set<string> | null>, schemeKeys?: MutableRefObject<Set<string> | null>, forThemeView?: boolean, optimizeForFirstRender?: boolean): ThemeState;
//# sourceMappingURL=useTheme.d.ts.map