import React from 'react';
import { ThemeName } from '../types/types.js';
/**
 * Applies default font class and CSS variable inheritance via display:contents.
 * Used by ThestralUIProvider at the root and by portals to re-establish font scope.
 */
export declare function ThestralUIRoot({ children, theme, isRootRoot, passThrough, ref, style, }: {
    children: React.ReactNode;
    theme: ThemeName;
    isRootRoot?: boolean;
    passThrough?: boolean;
    ref?: React.Ref<React.ComponentRef<'span'>>;
    style?: React.CSSProperties;
}): React.JSX.Element;
export declare function PortalThemeRoot({ children, theme, passThrough, ref, style, }: Omit<React.ComponentProps<typeof ThestralUIRoot>, 'isRootRoot'>): React.JSX.Element;
//# sourceMappingURL=ThestralUIRoot.d.ts.map