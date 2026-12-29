import type { ThestralUIElement } from '../../../styling/types/types.js';
import type { ReactNode, RefObject } from 'react';
import type { PopoverContentProps } from './popover.parts.js';
export interface ResponsivePopoverProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    placement?: string;
    contentId?: string;
    offset?: number;
    width?: number;
    labelledBy?: string;
    interactions?: Pick<PopoverContentProps, 'onEscapeKeyDown' | 'onPointerDownOutside' | 'onFocusOutside' | 'onInteractOutside' | 'onOpenAutoFocus' | 'onCloseAutoFocus' | 'disableFocusScope' | 'trapFocus' | 'alwaysDisable'>;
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
//# sourceMappingURL=responsive-popover-types.d.ts.map