import type { DragAxis, DragPoint } from '@thestralui/contracts/input/drag';
import { type ReactElement } from 'react';
type Options = {
    axis: DragAxis;
    disabled?: boolean;
    touchOnly?: boolean;
    /** A different owner invalidates every outstanding sample. */
    owner?: unknown;
    onStart?(point: DragPoint): void;
    onMove?(point: DragPoint): void;
    onEnd(point: DragPoint): void;
    onTap?(point: DragPoint): void;
    onCancel?(): void;
};
export declare function useDragSession(options: Options): {
    handlers: {};
    wrap: (child: ReactElement) => ReactElement<unknown, string | import("react").JSXElementConstructor<any>>;
    release(): void;
};
export {};
//# sourceMappingURL=drag-session.d.ts.map