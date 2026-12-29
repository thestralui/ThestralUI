import type { RefComponent } from '@thestralui/ui/runtime/refs/index';
import type { ReservedThemePropName, VariableValIn } from './styling.js';
import type { ReactNode } from 'react';
import type { ThemeKeys } from './index.js';
type ThemeUpdateValues = string extends ThemeKeys ? {} : {
    [Key in Exclude<ThemeKeys, ReservedThemePropName>]?: VariableValIn;
};
export type ThemeUpdateProps = ThemeUpdateValues & {
    children?: ReactNode;
};
export declare const ThemeUpdate: RefComponent<unknown, ThemeUpdateProps>;
export {};
//# sourceMappingURL=theme-update.d.ts.map