import type { CheckedState, CheckboxExtraProps as HeadlessCheckboxExtraProps } from '@thestralui/checkbox-headless';
import type { GetProps, NativeValue, StylePiece } from '@thestralui/core';
import React from 'react';
export declare const CheckboxIndicatorFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {
    active?: boolean | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export declare const CheckboxFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {
    active?: boolean | undefined;
    disabled?: boolean | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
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
export declare const Checkbox: import("@thestralui/core").Combined<import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "native" | keyof HeadlessCheckboxExtraProps | keyof CheckboxFrameActiveStyleProps> & HeadlessCheckboxExtraProps & {
    native?: NativeValue;
} & CheckboxFrameActiveStyleProps, import("@thestralui/core").StackStyleBase, Omit<{
    active?: boolean | undefined;
    disabled?: boolean | undefined;
}, "native" | keyof HeadlessCheckboxExtraProps | keyof CheckboxFrameActiveStyleProps>, import("@thestralui/core").StaticConfigPublic>, {
    Indicator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "activeStyle" | "forceMount"> & CheckboxIndicatorExtraProps & CheckboxIndicatorActiveStyleProps, import("@thestralui/core").StackStyleBase, Omit<{
        active?: boolean | undefined;
    }, "activeStyle" | "forceMount">, import("@thestralui/core").StaticConfigPublic>;
}>;
export {};
//# sourceMappingURL=Checkbox.d.ts.map