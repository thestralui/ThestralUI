import { type RefComponent } from '@thestralui/compose-refs';
import React from 'react';
import { createThemeUpdateState } from '../helpers/inlineTheme.js';
import type { ReservedThemePropName, ThemeKeys, VariableValIn } from '../types.js';
type ThemeUpdateValues = string extends ThemeKeys ? {} : {
    [Key in Exclude<ThemeKeys, ReservedThemePropName>]?: VariableValIn;
};
export type ThemeUpdateProps = ThemeUpdateValues & {
    children?: React.ReactNode;
};
export { createThemeUpdateState };
export declare const ThemeUpdate: RefComponent<unknown, ThemeUpdateProps>;
//# sourceMappingURL=ThemeUpdate.d.ts.map