import { type ComponentSize, type GetProps } from '../../../styling/types/types.js';
export type RadioGroupSize = ComponentSize | boolean;
export declare const RadioGroupFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps & Omit<import("../../../styling/types/RNExclusiveTypes.js").RNViewProps, keyof import("../../../styling/types/types.js").StackNonStyleProps> & {
    orientation?: import("../../../styling/types/types.js").FlatClauseString | NonNullable<"horizontal" | "vertical" | undefined> | import("../../../styling/types/types.js").FlatStyleObject<NonNullable<"horizontal" | "vertical" | undefined>> | undefined;
}, keyof {
    dir?: import("../../../behaviors/focus/RovingFocusGroup.js").RovingFocusGroupProps['dir'];
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    required?: boolean;
    disabled?: boolean;
    name?: string;
    native?: import('@thestralui/core/controls/platform').NativeValue;
    accentColor?: string;
}> & {
    dir?: import("../../../behaviors/focus/RovingFocusGroup.js").RovingFocusGroupProps['dir'];
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    required?: boolean;
    disabled?: boolean;
    name?: string;
    native?: import('@thestralui/core/controls/platform').NativeValue;
    accentColor?: string;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<Omit<{
    orientation?: "horizontal" | "vertical" | undefined;
}, "orientation">, keyof {
    dir?: import("../../../behaviors/focus/RovingFocusGroup.js").RovingFocusGroupProps['dir'];
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    required?: boolean;
    disabled?: boolean;
    name?: string;
    native?: import('@thestralui/core/controls/platform').NativeValue;
    accentColor?: string;
}>, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const RadioGroupItem: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, keyof {
    value: string;
    id?: string;
    labelledBy?: string;
    disabled?: boolean;
    activeStyle?: import("../../../styling/types/types.js").StylePiece;
    activeTheme?: string | null;
}> & {
    value: string;
    id?: string;
    labelledBy?: string;
    disabled?: boolean;
    activeStyle?: import("../../../styling/types/types.js").StylePiece;
    activeTheme?: string | null;
}, import("../../../styling/types/types.js").StackStyleBase, {
    disabled?: boolean | undefined;
    size?: RadioGroupSize | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const RadioGroupIndicator: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "forceMount"> & {
    forceMount?: boolean;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "forceMount">, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const RadioGroup: import("../../../styling/withStaticProperties.js").Combined<import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps & Omit<import("../../../styling/types/RNExclusiveTypes.js").RNViewProps, keyof import("../../../styling/types/types.js").StackNonStyleProps> & {
    orientation?: import("../../../styling/types/types.js").FlatClauseString | NonNullable<"horizontal" | "vertical" | undefined> | import("../../../styling/types/types.js").FlatStyleObject<NonNullable<"horizontal" | "vertical" | undefined>> | undefined;
}, keyof {
    dir?: import("../../../behaviors/focus/RovingFocusGroup.js").RovingFocusGroupProps['dir'];
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    required?: boolean;
    disabled?: boolean;
    name?: string;
    native?: import('@thestralui/core/controls/platform').NativeValue;
    accentColor?: string;
}> & {
    dir?: import("../../../behaviors/focus/RovingFocusGroup.js").RovingFocusGroupProps['dir'];
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    required?: boolean;
    disabled?: boolean;
    name?: string;
    native?: import('@thestralui/core/controls/platform').NativeValue;
    accentColor?: string;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<Omit<{
    orientation?: "horizontal" | "vertical" | undefined;
}, "orientation">, keyof {
    dir?: import("../../../behaviors/focus/RovingFocusGroup.js").RovingFocusGroupProps['dir'];
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    required?: boolean;
    disabled?: boolean;
    name?: string;
    native?: import('@thestralui/core/controls/platform').NativeValue;
    accentColor?: string;
}>, import("../../../styling/types/types.js").StaticConfigPublic>, {
    Item: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, keyof {
        value: string;
        id?: string;
        labelledBy?: string;
        disabled?: boolean;
        activeStyle?: import("../../../styling/types/types.js").StylePiece;
        activeTheme?: string | null;
    }> & {
        value: string;
        id?: string;
        labelledBy?: string;
        disabled?: boolean;
        activeStyle?: import("../../../styling/types/types.js").StylePiece;
        activeTheme?: string | null;
    }, import("../../../styling/types/types.js").StackStyleBase, {
        disabled?: boolean | undefined;
        size?: RadioGroupSize | undefined;
    }, import("../../../styling/types/types.js").StaticConfigPublic>;
    Indicator: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "forceMount"> & {
        forceMount?: boolean;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "forceMount">, import("../../../styling/types/types.js").StaticConfigPublic>;
}>;
export type RadioGroupProps = GetProps<typeof RadioGroup>;
//# sourceMappingURL=radio-group.skin.d.ts.map