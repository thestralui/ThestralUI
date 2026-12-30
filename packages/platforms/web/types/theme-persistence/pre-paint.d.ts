import type { ValueObject } from './types.js';
export type ThemeScriptOptions = {
    forcedTheme?: string;
    storageKey: string;
    attribute: string;
    enableSystem: boolean;
    defaultTheme: string;
    value?: ValueObject;
    attrs: readonly string[];
};
export declare function themeScript({ forcedTheme, storageKey, attribute, enableSystem, defaultTheme, value, attrs, }: ThemeScriptOptions): string;
//# sourceMappingURL=pre-paint.d.ts.map