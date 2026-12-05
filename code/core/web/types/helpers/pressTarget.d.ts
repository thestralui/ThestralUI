import type { Insets, LayoutEvent, ThestralUIComponentStateRef } from '../types.js';
type PressProps = {
    hitSlop?: number | Insets | null;
    onLayout?: (event: LayoutEvent) => void;
};
export declare function mergeHitSlop(first: PressProps['hitSlop'], second: PressProps['hitSlop']): {
    left: number;
    right: number;
    top: number;
    bottom: number;
};
export declare function applyNativePressTarget(props: PressProps, style: {
    width?: unknown;
    height?: unknown;
} | null | undefined, state: ThestralUIComponentStateRef & {
    pressInsets?: {
        x: number;
        y: number;
    };
}, density?: number): void;
export {};
//# sourceMappingURL=pressTarget.d.ts.map