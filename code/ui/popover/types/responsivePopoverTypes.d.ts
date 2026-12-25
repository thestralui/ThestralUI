import type { ThestralUIElement } from '@thestralui/core';
import type { ReactNode, RefObject } from 'react';
export interface ResponsivePopoverProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    placement?: string;
    contentId?: string;
    offset?: number;
    width?: number;
    labelledBy?: string;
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
    enableRemoveScroll?: boolean;
    dismissible: boolean;
    keepMounted: boolean;
}
//# sourceMappingURL=responsivePopoverTypes.d.ts.map