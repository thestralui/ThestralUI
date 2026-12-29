import { type ComponentSize } from '../../../styling/types/types.js';
import { type SelectProps as SelectBehaviorProps, type SelectScopedProps } from './index.js';
export type SelectSize = ComponentSize | boolean;
export declare const SelectTrigger: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
    scope?: import("./select.types.js").SelectScopes;
}, import("../../../styling/types/types.js").StackStyleBase, {
    size?: SelectSize | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const SelectValue: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps & Omit<import("../../../styling/types/RNExclusiveTypes.js").RNTextProps, keyof import("../../../styling/types/types.js").TextNonStyleProps | keyof import("../../../styling/types/types.js").TextStylePropsBase>, "placeholder" | "scope" | "separator"> & {
    placeholder?: React.ReactNode;
    separator?: string;
} & {
    scope?: import("./select.types.js").SelectScopes;
}, import("../../../styling/types/types.js").TextStylePropsBase, {
    size?: SelectSize | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const SelectIcon: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
    size?: SelectSize | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const SelectGroup: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
    scope?: import("./select.types.js").SelectScopes;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const SelectLabel: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps & Omit<import("../../../styling/types/RNExclusiveTypes.js").RNTextProps, keyof import("../../../styling/types/types.js").TextNonStyleProps | keyof import("../../../styling/types/types.js").TextStylePropsBase>, "scope"> & {
    scope?: import("./select.types.js").SelectScopes;
}, import("../../../styling/types/types.js").TextStylePropsBase, {
    size?: SelectSize | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const SelectItem: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope" | keyof import("./select-item.js").SelectItemExtraProps> & import("./select-item.js").SelectItemExtraProps & {
    scope?: import("./select.types.js").SelectScopes;
}, import("../../../styling/types/types.js").StackStyleBase, {
    size?: SelectSize | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const SelectItemText: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps & Omit<import("../../../styling/types/RNExclusiveTypes.js").RNTextProps, keyof import("../../../styling/types/types.js").TextNonStyleProps | keyof import("../../../styling/types/types.js").TextStylePropsBase>, "scope"> & {
    scope?: import("./select.types.js").SelectScopes;
}, import("../../../styling/types/types.js").TextStylePropsBase, {
    size?: SelectSize | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const SelectItemIndicator: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
    scope?: string;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const SelectIndicator: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
    scope?: import("./select.types.js").SelectScopes;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const SelectViewport: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "disableScroll" | "scope"> & {
    disableScroll?: boolean;
} & {
    scope?: import("./select.types.js").SelectScopes;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "disableScroll" | "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const SelectScrollUpButton: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
    scope?: import("./select.types.js").SelectScopes;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const SelectScrollDownButton: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
    scope?: import("./select.types.js").SelectScopes;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const SelectSeparator: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
export type SelectRootProps<Value extends string, Multiple extends boolean | undefined = false> = Omit<SelectScopedProps<SelectBehaviorProps<Value, Multiple>>, 'size'> & {
    size?: SelectSize;
};
export declare function SelectRoot<Value extends string = string, Multiple extends boolean | undefined = false>({ size, ...props }: SelectRootProps<Value, Multiple>): import("react").JSX.Element;
export declare const selectParts: {
    Adapt: import("../../../styling/withStaticProperties.js").Combined<(props: import("../../overlays/adapt/index.js").AdaptProps) => import("react").JSX.Element, {
        Contents: typeof import("../../overlays/adapt/index.js").AdaptContents;
    }>;
    Content: typeof import("./select-content.js").SelectContent;
    FocusScope: (props: import("../../../behaviors/focus/scope/FocusScopeController.js").FocusScopeControllerProps) => import("react").JSX.Element;
    Group: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Icon: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
        size?: SelectSize | undefined;
    }, import("../../../styling/types/types.js").StaticConfigPublic>;
    Indicator: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Item: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope" | keyof import("./select-item.js").SelectItemExtraProps> & import("./select-item.js").SelectItemExtraProps & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, {
        size?: SelectSize | undefined;
    }, import("../../../styling/types/types.js").StaticConfigPublic>;
    ItemIndicator: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: string;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    ItemText: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps & Omit<import("../../../styling/types/RNExclusiveTypes.js").RNTextProps, keyof import("../../../styling/types/types.js").TextNonStyleProps | keyof import("../../../styling/types/types.js").TextStylePropsBase>, "scope"> & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").TextStylePropsBase, {
        size?: SelectSize | undefined;
    }, import("../../../styling/types/types.js").StaticConfigPublic>;
    Label: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps & Omit<import("../../../styling/types/RNExclusiveTypes.js").RNTextProps, keyof import("../../../styling/types/types.js").TextNonStyleProps | keyof import("../../../styling/types/types.js").TextStylePropsBase>, "scope"> & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").TextStylePropsBase, {
        size?: SelectSize | undefined;
    }, import("../../../styling/types/types.js").StaticConfigPublic>;
    ScrollDownButton: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    ScrollUpButton: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Separator: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
    Trigger: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, {
        size?: SelectSize | undefined;
    }, import("../../../styling/types/types.js").StaticConfigPublic>;
    Value: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps & Omit<import("../../../styling/types/RNExclusiveTypes.js").RNTextProps, keyof import("../../../styling/types/types.js").TextNonStyleProps | keyof import("../../../styling/types/types.js").TextStylePropsBase>, "placeholder" | "scope" | "separator"> & {
        placeholder?: React.ReactNode;
        separator?: string;
    } & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").TextStylePropsBase, {
        size?: SelectSize | undefined;
    }, import("../../../styling/types/types.js").StaticConfigPublic>;
    Viewport: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "disableScroll" | "scope"> & {
        disableScroll?: boolean;
    } & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "disableScroll" | "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
};
export declare const Select: import("../../../styling/withStaticProperties.js").Combined<typeof SelectRoot, {
    Adapt: import("../../../styling/withStaticProperties.js").Combined<(props: import("../../overlays/adapt/index.js").AdaptProps) => import("react").JSX.Element, {
        Contents: typeof import("../../overlays/adapt/index.js").AdaptContents;
    }>;
    Content: typeof import("./select-content.js").SelectContent;
    FocusScope: (props: import("../../../behaviors/focus/scope/FocusScopeController.js").FocusScopeControllerProps) => import("react").JSX.Element;
    Group: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Icon: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
        size?: SelectSize | undefined;
    }, import("../../../styling/types/types.js").StaticConfigPublic>;
    Indicator: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Item: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope" | keyof import("./select-item.js").SelectItemExtraProps> & import("./select-item.js").SelectItemExtraProps & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, {
        size?: SelectSize | undefined;
    }, import("../../../styling/types/types.js").StaticConfigPublic>;
    ItemIndicator: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: string;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    ItemText: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps & Omit<import("../../../styling/types/RNExclusiveTypes.js").RNTextProps, keyof import("../../../styling/types/types.js").TextNonStyleProps | keyof import("../../../styling/types/types.js").TextStylePropsBase>, "scope"> & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").TextStylePropsBase, {
        size?: SelectSize | undefined;
    }, import("../../../styling/types/types.js").StaticConfigPublic>;
    Label: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps & Omit<import("../../../styling/types/RNExclusiveTypes.js").RNTextProps, keyof import("../../../styling/types/types.js").TextNonStyleProps | keyof import("../../../styling/types/types.js").TextStylePropsBase>, "scope"> & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").TextStylePropsBase, {
        size?: SelectSize | undefined;
    }, import("../../../styling/types/types.js").StaticConfigPublic>;
    ScrollDownButton: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    ScrollUpButton: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Separator: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
    Trigger: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, {
        size?: SelectSize | undefined;
    }, import("../../../styling/types/types.js").StaticConfigPublic>;
    Value: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps & Omit<import("../../../styling/types/RNExclusiveTypes.js").RNTextProps, keyof import("../../../styling/types/types.js").TextNonStyleProps | keyof import("../../../styling/types/types.js").TextStylePropsBase>, "placeholder" | "scope" | "separator"> & {
        placeholder?: React.ReactNode;
        separator?: string;
    } & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").TextStylePropsBase, {
        size?: SelectSize | undefined;
    }, import("../../../styling/types/types.js").StaticConfigPublic>;
    Viewport: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "disableScroll" | "scope"> & {
        disableScroll?: boolean;
    } & {
        scope?: import("./select.types.js").SelectScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "disableScroll" | "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Root: typeof SelectRoot;
}>;
//# sourceMappingURL=select.skin.d.ts.map