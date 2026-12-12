import React from 'react';
import { ThemeName } from '../types.js';
/**
 * Applies default font class and CSS variable inheritance via display:contents.
 * Used by ThestralUIProvider at the root and by portals to re-establish font scope.
 * Pass trackMount to also handle the t_unmounted class for CSS animation gating.
 */
export declare function ThestralUIRoot({ children, theme, isRootRoot, passThrough, ref, style, }: {
    children: React.ReactNode;
    theme: ThemeName;
    isRootRoot?: boolean;
    passThrough?: boolean;
    ref?: React.Ref<HTMLSpanElement>;
    style?: React.CSSProperties;
}): React.JSX.Element;
//# sourceMappingURL=ThestralUIRoot.d.ts.map