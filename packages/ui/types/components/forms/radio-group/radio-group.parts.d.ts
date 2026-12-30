import type { GetProps, StylePiece, WithDeclaredVariants } from '../../../styling/types/types.js';
import type { RadioGroupContextValue, RadioGroupItemContextValue } from './radio-group.headless.js';
import { type RovingFocusGroupProps } from '../../../behaviors/focus/RovingFocusGroup.js';
import React from 'react';
export declare const RadioGroupItemFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
    disabled?: boolean | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const RadioGroupIndicatorFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
declare const RadioGroupFrameBase: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
    orientation?: "horizontal" | "vertical" | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const RadioGroupFrame: WithDeclaredVariants<typeof RadioGroupFrameBase, 'orientation'>;
type RadioGroupIndicatorExtraProps = {
    forceMount?: boolean;
};
export type RadioGroupIndicatorProps = GetProps<typeof RadioGroupIndicatorFrame> & RadioGroupIndicatorExtraProps;
export declare const RadioGroupContext: React.Context<RadioGroupContextValue>;
export declare const RadioGroupItemContext: React.Context<RadioGroupItemContextValue>;
type RadioGroupItemExtraProps = {
    value: string;
    id?: string;
    labelledBy?: string;
    disabled?: boolean;
    activeStyle?: StylePiece;
    activeTheme?: string | null;
};
export type RadioGroupItemProps = GetProps<typeof RadioGroupItemFrame> & RadioGroupItemExtraProps;
type RadioGroupExtraProps = {
    dir?: RovingFocusGroupProps['dir'];
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    required?: boolean;
    disabled?: boolean;
    name?: string;
    native?: import('@thestralui/core/controls/platform').NativeValue;
    accentColor?: string;
};
export type RadioGroupProps = GetProps<typeof RadioGroupFrame> & RadioGroupExtraProps;
export declare const RadioGroup: import("../../../styling/withStaticProperties.js").Combined<import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps & Omit<import("../../../styling/types/RNExclusiveTypes.js").RNViewProps, keyof import("../../../styling/types/types.js").StackNonStyleProps> & {
    orientation?: import("../../../styling/types/types.js").FlatClauseString | NonNullable<"horizontal" | "vertical" | undefined> | import("../../../styling/types/types.js").FlatStyleObject<NonNullable<"horizontal" | "vertical" | undefined>> | undefined;
}, keyof RadioGroupExtraProps> & RadioGroupExtraProps, import("../../../styling/types/types.js").StackStyleBase, Omit<Omit<{
    orientation?: "horizontal" | "vertical" | undefined;
}, "orientation">, keyof RadioGroupExtraProps>, import("../../../styling/types/types.js").StaticConfigPublic>, {
    Item: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, keyof RadioGroupItemExtraProps> & RadioGroupItemExtraProps, import("../../../styling/types/types.js").StackStyleBase, Omit<{
        disabled?: boolean | undefined;
    }, keyof RadioGroupItemExtraProps>, import("../../../styling/types/types.js").StaticConfigPublic>;
    Indicator: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "forceMount"> & RadioGroupIndicatorExtraProps, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "forceMount">, import("../../../styling/types/types.js").StaticConfigPublic>;
}>;
export {};
//# sourceMappingURL=radio-group.parts.d.ts.map