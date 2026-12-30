import { type ComponentSize } from '../../../styling/types/types.js';
export type TabsSize = ComponentSize | boolean;
export declare const TabsFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "__scopeTabs" | "activationMode" | "defaultValue" | "dir" | "native" | "onValueChange" | "orientation" | "value"> & {
    __scopeTabs?: string;
} & {
    native?: import("@thestralui/core/controls/platform").NativeValue<'mobile' | 'ios' | 'android'>;
    value?: string;
    defaultValue?: string | undefined;
    onValueChange?: ((value: string) => void) | undefined;
    orientation?: import("../../../behaviors/focus/RovingFocusGroup.js").RovingFocusGroupProps['orientation'];
    dir?: import("../../../behaviors/focus/RovingFocusGroup.js").RovingFocusGroupProps['dir'];
    activationMode?: 'automatic' | 'manual';
}, import("../../../styling/types/types.js").StackStyleBase, {
    size?: TabsSize | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const TabsList: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "__scopeGroup" | keyof import("../../layout/group/index.js").GroupExtraProps> & import("../../layout/group/index.js").GroupExtraProps & {
    __scopeGroup?: import("../../../hooks/create-context/index.js").Scope;
}, "__scopeTabs" | "disabled" | "loop"> & {
    __scopeTabs?: string;
} & {
    loop?: boolean;
    disabled?: boolean;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<Omit<{}, "__scopeGroup" | keyof import("../../layout/group/index.js").GroupExtraProps>, "__scopeTabs" | "disabled" | "loop">, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const TabsTab: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "__scopeTabs" | "activeStyle" | "activeTheme" | "onInteraction" | "value"> & {
    __scopeTabs?: string;
} & {
    value: string;
    onInteraction?: (type: import("./tabs.parts.js").InteractionType, layout: import("./tabs.parts.js").TabLayout | null) => void;
    activeStyle?: import("../../../styling/types/types.js").StylePiece;
    activeTheme?: string | null;
}, import("../../../styling/types/types.js").StackStyleBase, {
    disabled?: boolean | undefined;
    size?: TabsSize | undefined;
    unstyled?: boolean | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const TabsContent: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "__scopeTabs" | "forceMount" | "value"> & {
    __scopeTabs?: string;
} & {
    value: string;
    forceMount?: boolean;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "__scopeTabs" | "forceMount" | "value">, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const Tabs: import("../../../styling/withStaticProperties.js").Combined<import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "__scopeTabs" | "activationMode" | "defaultValue" | "dir" | "native" | "onValueChange" | "orientation" | "value"> & {
    __scopeTabs?: string;
} & {
    native?: import("@thestralui/core/controls/platform").NativeValue<'mobile' | 'ios' | 'android'>;
    value?: string;
    defaultValue?: string | undefined;
    onValueChange?: ((value: string) => void) | undefined;
    orientation?: import("../../../behaviors/focus/RovingFocusGroup.js").RovingFocusGroupProps['orientation'];
    dir?: import("../../../behaviors/focus/RovingFocusGroup.js").RovingFocusGroupProps['dir'];
    activationMode?: 'automatic' | 'manual';
}, import("../../../styling/types/types.js").StackStyleBase, {
    size?: TabsSize | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>, {
    Frame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
    List: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "__scopeGroup" | keyof import("../../layout/group/index.js").GroupExtraProps> & import("../../layout/group/index.js").GroupExtraProps & {
        __scopeGroup?: import("../../../hooks/create-context/index.js").Scope;
    }, "__scopeTabs" | "disabled" | "loop"> & {
        __scopeTabs?: string;
    } & {
        loop?: boolean;
        disabled?: boolean;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<Omit<{}, "__scopeGroup" | keyof import("../../layout/group/index.js").GroupExtraProps>, "__scopeTabs" | "disabled" | "loop">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Tab: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "__scopeTabs" | "activeStyle" | "activeTheme" | "onInteraction" | "value"> & {
        __scopeTabs?: string;
    } & {
        value: string;
        onInteraction?: (type: import("./tabs.parts.js").InteractionType, layout: import("./tabs.parts.js").TabLayout | null) => void;
        activeStyle?: import("../../../styling/types/types.js").StylePiece;
        activeTheme?: string | null;
    }, import("../../../styling/types/types.js").StackStyleBase, {
        disabled?: boolean | undefined;
        size?: TabsSize | undefined;
        unstyled?: boolean | undefined;
    }, import("../../../styling/types/types.js").StaticConfigPublic>;
    Content: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "__scopeTabs" | "forceMount" | "value"> & {
        __scopeTabs?: string;
    } & {
        value: string;
        forceMount?: boolean;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "__scopeTabs" | "forceMount" | "value">, import("../../../styling/types/types.js").StaticConfigPublic>;
}>;
//# sourceMappingURL=tabs.skin.d.ts.map