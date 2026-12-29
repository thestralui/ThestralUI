export type Side = 'top' | 'bottom' | 'left' | 'right';
export type Placement = Side | `${Side}-${'start' | 'end'}`;
export type Strategy = 'absolute' | 'fixed';
export interface Rect {
    x: number;
    y: number;
    width: number;
    height: number;
}
export interface PositionState {
    placement: Placement;
    strategy: Strategy;
    rects: {
        reference: Rect;
        floating: Rect;
    };
    x: number;
    y: number;
}
type Offset = number | {
    mainAxis?: number;
    crossAxis?: number;
    alignmentAxis?: number | null;
};
export type OffsetOptions = Offset | ((state: PositionState) => Offset);
export interface OverflowOptions {
    padding?: number | Partial<Record<Side, number>>;
    altBoundary?: boolean;
}
export interface ShiftOptions extends OverflowOptions {
    mainAxis?: boolean;
    crossAxis?: boolean;
}
export interface FlipOptions extends ShiftOptions {
    fallbackPlacements?: Placement[];
    fallbackStrategy?: 'bestFit' | 'initialPlacement';
    flipAlignment?: boolean;
    fallbackAxisSideDirection?: 'none' | 'start' | 'end';
}
export interface PositionOptions {
    placement?: Placement;
    strategy?: Strategy;
    offset?: OffsetOptions;
    stayInFrame?: boolean | ShiftOptions;
    allowFlip?: boolean | FlipOptions;
    resize?: boolean | OverflowOptions;
    disableRTL?: boolean;
    arrowSize?: number;
}
export interface Positioning<Host = unknown> {
    useFloating(options: PositionOptions & {
        open?: boolean;
    }): {
        x: number;
        y: number;
        placement: Placement;
        strategy: Strategy;
        isPositioned: boolean;
        refs: {
            setReference(host: Host | null): void;
            setFloating(host: Host | null): void;
        };
        arrow?: {
            x?: number;
            y?: number;
            centerOffset: number;
        };
        update(): void;
    };
}
export {};
//# sourceMappingURL=positioning.d.ts.map