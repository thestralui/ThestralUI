import type { ValueObject } from './types';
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
