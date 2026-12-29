import { type RefComponent } from '../../runtime/refs/index.js';
import React from 'react';
import { createThemeUpdateState } from './inlineTheme.js';
import type { ReservedThemePropName, ThemeKeys, VariableValIn } from '../types/types.js';
type ThemeUpdateValues = string extends ThemeKeys ? {} : {
    [Key in Exclude<ThemeKeys, ReservedThemePropName>]?: VariableValIn;
};
export type ThemeUpdateProps = ThemeUpdateValues & {
    children?: React.ReactNode;
};
export { createThemeUpdateState };
export declare const ThemeUpdate: RefComponent<unknown, ThemeUpdateProps>;
//# sourceMappingURL=ThemeUpdate.d.ts.map