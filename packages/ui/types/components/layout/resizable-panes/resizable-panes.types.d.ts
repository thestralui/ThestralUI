import type { ReactNode } from 'react';
import type { Named, Value } from '../../control.types.js';
export type ResizablePanesProps = Named & Value<number> & {
    first: ReactNode;
    second: ReactNode;
    orientation?: 'horizontal' | 'vertical';
    minFirst?: number;
    minSecond?: number;
    step?: number;
    disabled?: boolean;
    onResizeEnd?: (percent: number) => void;
};
//# sourceMappingURL=resizable-panes.types.d.ts.map