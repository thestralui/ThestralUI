import type { ThestralUIElement } from '@thestralui/core';
import type { ReactNode, RefObject } from 'react';
export interface ResponsivePopoverProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    placement?: string;
    anchorID?: string;
    anchorRef: RefObject<ThestralUIElement | null>;
    anchorRect?: {
        x: number;
        y: number;
        width: number;
        height: number;
    } | null;
    children: ReactNode;
    label?: string;
    dismissible: boolean;
    keepMounted: boolean;
}
//# sourceMappingURL=responsivePopoverTypes.d.ts.map