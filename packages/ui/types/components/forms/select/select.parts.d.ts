import type { GetProps } from '../../../styling/types/types.js';
import * as React from 'react';
import { SelectContent } from './select-content.js';
import type { SelectProps, SelectScopedProps, SelectValueForMode } from './select.types.js';
export type SelectValue<Value extends string = string, Multiple extends boolean | undefined = false> = SelectValueForMode<Value, Multiple>;
export declare const SelectValueFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, import("../../../styling/types/types.js").TextNonStyleProps & Omit<import("../../../styling/types/RNExclusiveTypes.js").RNTextProps, keyof import("../../../styling/types/types.js").TextNonStyleProps | keyof import("../../../styling/types/types.js").TextStylePropsBase>, import("../../../styling/types/types.js").TextStylePropsBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
export type SelectValueExtraProps = SelectScopedProps<{
    placeholder?: React.ReactNode;
    separator?: string;
}>;
export type SelectValueProps = GetProps<typeof SelectValueFrame> & SelectValueExtraProps;
export declare const SelectValue: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps & Omit<import("../../../styling/types/RNExclusiveTypes.js").RNTextProps, keyof import("../../../styling/types/types.js").TextNonStyleProps | keyof import("../../../styling/types/types.js").TextStylePropsBase>, "placeholder" | "scope" | "separator"> & {
    placeholder?: React.ReactNode;
    separator?: string;
} & {
    scope?: import("./select.types.js").SelectScopes;
}, import("../../../styling/types/types.js").TextStylePropsBase, Omit<{}, "placeholder" | "scope" | "separator">, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const SelectIcon: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const SelectItemIndicatorFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
export type SelectItemIndicatorProps = SelectScopedProps<GetProps<typeof SelectItemIndicatorFrame>>;
export declare const SelectItemIndicator: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
    scope?: string;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const SelectIndicatorFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
export type SelectIndicatorProps = GetProps<typeof SelectIndicatorFrame>;
export declare const SelectIndicator: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
    scope?: import("./select.types.js").SelectScopes;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const SelectGroupFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const SelectGroup: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
    scope?: import("./select.types.js").SelectScopes;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const SelectLabelFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, import("../../../styling/types/types.js").TextNonStyleProps & Omit<import("../../../styling/types/RNExclusiveTypes.js").RNTextProps, keyof import("../../../styling/types/types.js").TextNonStyleProps | keyof import("../../../styling/types/types.js").TextStylePropsBase>, import("../../../styling/types/types.js").TextStylePropsBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
export type SelectLabelProps = SelectScopedProps<GetProps<typeof SelectLabelFrame>>;
export declare const SelectLabel: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps & Omit<import("../../../styling/types/RNExclusiveTypes.js").RNTextProps, keyof import("../../../styling/types/types.js").TextNonStyleProps | keyof import("../../../styling/types/types.js").TextStylePropsBase>, "scope"> & {
    scope?: import("./select.types.js").SelectScopes;
}, import("../../../styling/types/types.js").TextStylePropsBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const SelectSeparator: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare function SelectRoot<Value extends string = string, Multiple extends boolean | undefined = false>(props: SelectScopedProps<SelectProps<Value, Multiple>>): React.JSX.Element;
export declare const Select: import("../../../styling/withStaticProperties.js").Combined<typeof SelectRoot, {
    Root: typeof SelectRoot;
    Adapt: import("../../../styling/withStaticProperties.js").Combined<(props: import("../../overlays/adapt/index.js").AdaptProps) => React.JSX.Element, {
        Contents: typeof import("../../overlays/adapt/index.js").AdaptContents;
    }>;
    Content: typeof SelectContent;
    Group: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Icon: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
    Item: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope" | keyof import("./select-item.js").SelectItemExtraProps> & import("./select-item.js").SelectItemExtraProps & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope" | keyof import("./select-item.js").SelectItemExtraProps>, import("../../../styling/types/types.js").StaticConfigPublic>;
    ItemIndicator: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: string;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    ItemText: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps & Omit<import("../../../styling/types/RNExclusiveTypes.js").RNTextProps, keyof import("../../../styling/types/types.js").TextNonStyleProps | keyof import("../../../styling/types/types.js").TextStylePropsBase>, "scope"> & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").TextStylePropsBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Label: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps & Omit<import("../../../styling/types/RNExclusiveTypes.js").RNTextProps, keyof import("../../../styling/types/types.js").TextNonStyleProps | keyof import("../../../styling/types/types.js").TextStylePropsBase>, "scope"> & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").TextStylePropsBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    ScrollDownButton: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    ScrollUpButton: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Separator: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
    Trigger: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Value: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps & Omit<import("../../../styling/types/RNExclusiveTypes.js").RNTextProps, keyof import("../../../styling/types/types.js").TextNonStyleProps | keyof import("../../../styling/types/types.js").TextStylePropsBase>, "placeholder" | "scope" | "separator"> & {
        placeholder?: React.ReactNode;
        separator?: string;
    } & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").TextStylePropsBase, Omit<{}, "placeholder" | "scope" | "separator">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Viewport: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "disableScroll" | "scope"> & {
        disableScroll?: boolean;
    } & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "disableScroll" | "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Indicator: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    FocusScope: (props: import("../../../behaviors/focus/scope/FocusScopeController.js").FocusScopeControllerProps) => React.JSX.Element;
}>;
//# sourceMappingURL=select.parts.d.ts.map