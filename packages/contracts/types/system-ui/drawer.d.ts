import type { ReactNode } from 'react';
export type DrawerHostProps = {
    children: ReactNode;
    panel: ReactNode;
    label: string;
    open: boolean;
    direction: 'ltr' | 'rtl';
    left: boolean;
    width: number;
    dismissOnBackdrop: boolean;
    onOpenChange: (next: boolean) => void;
    testID?: string;
};
//# sourceMappingURL=drawer.d.ts.map