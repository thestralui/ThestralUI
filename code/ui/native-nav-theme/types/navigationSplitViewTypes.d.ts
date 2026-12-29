import type { PropsWithChildren, ReactNode } from 'react';
export interface NavigationSplitViewProps extends PropsWithChildren {
    sidebar: ReactNode;
    minimumWidth?: number;
    /** Enable after installing the app's native split view hosts. */
    nativeSplitEnabled?: boolean;
    direction?: 'rtl' | 'ltr';
}
//# sourceMappingURL=navigationSplitViewTypes.d.ts.map