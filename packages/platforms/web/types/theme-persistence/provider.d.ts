import * as React from 'react';
import type { ThemeProviderProps } from './UseThemeProps.js';
type RenderScript = (source: string) => React.ReactNode;
export declare const ThemeProvider: React.FunctionComponent<ThemeProviderProps & {
    renderScript?: RenderScript;
}>;
export {};
//# sourceMappingURL=provider.d.ts.map