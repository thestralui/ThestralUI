import type { ReactNode } from 'react';
import type { Named } from '../../control.types.js';
export type DrawerProps = Named & {
    children: ReactNode;
    renderPanel: (close: () => void) => ReactNode;
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (next: boolean) => void;
    side?: 'start' | 'end';
    width?: number;
    dismissOnBackdrop?: boolean;
    disabled?: boolean;
};
//# sourceMappingURL=drawer.types.d.ts.map