import type { Insets, LayoutEvent, ThestralUIComponentStateRef } from './types/types.js';
export { mergeHitSlop } from '@thestralui/core/geometry/hit-area';
export { webPressTarget } from '@thestralui/core/style/to-css/webPressTarget';
type PressProps = {
    hitSlop?: number | Insets | null;
    pressRetentionOffset?: number | Insets | null;
    onLayout?: (event: LayoutEvent) => void;
};
export declare function applyNativePressTarget(props: PressProps, style: {
    width?: unknown;
    height?: unknown;
} | null | undefined, state: ThestralUIComponentStateRef & {
    pressInsets?: {
        x: number;
        y: number;
    };
}, density?: number, adjacent?: 'row' | 'column', gap?: number): void;
//# sourceMappingURL=pressTarget.d.ts.map