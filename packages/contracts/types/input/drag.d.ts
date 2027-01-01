import type { ReactElement } from 'react';
export type DragAxis = 'x' | 'y' | 'ink';
export type DragPoint = {
    x: number;
    y: number;
    dx: number;
    dy: number;
    vx: number;
    vy: number;
};
export type DragOwner = {
    begin(point: DragPoint): void;
    move(point: DragPoint): boolean;
    end(point: DragPoint): boolean;
    cancel(): void;
};
export type DragBinding = {
    handlers: object;
    wrap: (child: ReactElement) => ReactElement;
    release: () => void;
};
export type DragPort = (axis: DragAxis, owner: DragOwner, touchOnly: boolean) => DragBinding;
//# sourceMappingURL=drag.d.ts.map