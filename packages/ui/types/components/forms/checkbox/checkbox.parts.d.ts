import type { CheckedState, CheckboxExtraProps as HeadlessCheckboxExtraProps } from './checkbox.headless.js';
import type { GetProps, StylePiece } from '../../../styling/types/types.js';
import type { NativeValue } from '@thestralui/core/controls/platform';
import React from 'react';
export declare const CheckboxIndicatorFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
    active?: boolean | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const CheckboxFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
    active?: boolean | undefined;
    disabled?: boolean | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
type CheckboxExtraProps = HeadlessCheckboxExtraProps & {
    native?: NativeValue;
};
type CheckboxFrameActiveStyleProps = {
    activeStyle?: StylePiece;
    activeTheme?: string | null;
};
type CheckboxIndicatorActiveStyleProps = {
    activeStyle?: StylePiece;
};
export type CheckboxProps = GetProps<typeof CheckboxFrame> & CheckboxExtraProps & CheckboxFrameActiveStyleProps;
type CheckboxIndicatorExtraProps = {
    /**
     * Used to force mounting when more control is needed. Useful when
     * controlling animation with React animation libraries.
     */
    forceMount?: boolean;
};
export type CheckboxIndicatorProps = GetProps<typeof CheckboxIndicatorFrame> & CheckboxIndicatorExtraProps & CheckboxIndicatorActiveStyleProps;
export declare const CheckboxContext: React.Context<{
    checked: CheckedState;
    disabled?: boolean;
}>;
export declare const Checkbox: import("../../../styling/withStaticProperties.js").Combined<import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "native" | keyof HeadlessCheckboxExtraProps | keyof CheckboxFrameActiveStyleProps> & HeadlessCheckboxExtraProps & {
    native?: NativeValue;
} & CheckboxFrameActiveStyleProps, import("../../../styling/types/types.js").StackStyleBase, Omit<{
    active?: boolean | undefined;
    disabled?: boolean | undefined;
}, "native" | keyof HeadlessCheckboxExtraProps | keyof CheckboxFrameActiveStyleProps>, import("../../../styling/types/types.js").StaticConfigPublic>, {
    Indicator: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "activeStyle" | "forceMount"> & CheckboxIndicatorExtraProps & CheckboxIndicatorActiveStyleProps, import("../../../styling/types/types.js").StackStyleBase, Omit<{
        active?: boolean | undefined;
    }, "activeStyle" | "forceMount">, import("../../../styling/types/types.js").StaticConfigPublic>;
}>;
export {};
//# sourceMappingURL=checkbox.parts.d.ts.map