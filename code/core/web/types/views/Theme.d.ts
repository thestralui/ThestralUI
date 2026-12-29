import { type RefComponent } from '@thestralui/compose-refs';
import React from 'react';
import type { ThemeState, UseThemeWithStateProps } from '../types.js';
type ThemeComponentPropsOnly = UseThemeWithStateProps & {
    contain?: boolean;
};
export declare const Theme: RefComponent<unknown, ThemeComponentPropsOnly>;
export declare function themeClassName(state: ThemeState, isRoot?: boolean, forceScheme?: boolean): string;
export declare function getThemedChildren(children: React.ReactNode, state: ThemeState | {
    languageClassName: string;
}, props?: ThemeComponentPropsOnly, isRoot?: boolean): React.JSX.Element;
export {};
//# sourceMappingURL=Theme.d.ts.map