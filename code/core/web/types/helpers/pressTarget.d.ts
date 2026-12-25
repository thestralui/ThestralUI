import type { Insets, LayoutEvent, ThestralUIComponentStateRef } from '../types.js';
export declare const webPressTarget = ":is([data-pressable],.t_press_target,:where(.is_View,.is_Text,.is_DOM):is(button,[role=button],[role=checkbox],[role=combobox],[role=link],[role=radio],[role=switch],[role=tab]))";
type PressProps = {
    hitSlop?: number | Insets | null;
    pressRetentionOffset?: number | Insets | null;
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
}, density?: number, adjacent?: 'row' | 'column', gap?: number): void;
export {};
//# sourceMappingURL=pressTarget.d.ts.map