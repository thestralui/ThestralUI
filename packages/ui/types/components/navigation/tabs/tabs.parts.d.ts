import { type NativeValue } from '@thestralui/core/controls/platform';
import { type RovingFocusGroupProps } from '../../../behaviors/focus/RovingFocusGroup.js';
import type { GetProps, StylePiece, ThestralUIElement } from '../../../styling/types/types.js';
import * as React from 'react';
import type { LayoutRectangle } from '../../../styling/types/native/index.js';
export declare const TabsFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const TabsListFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "__scopeGroup" | keyof import("../../layout/group/index.js").GroupExtraProps> & import("../../layout/group/index.js").GroupExtraProps & {
    __scopeGroup?: import("../../../hooks/create-context/index.js").Scope;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "__scopeGroup" | keyof import("../../layout/group/index.js").GroupExtraProps>, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const TabsTabFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
    disabled?: boolean | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const TabsContentFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
type TabsScopeProps = {
    __scopeTabs?: string;
};
type TabsFrameProps = GetProps<typeof TabsFrame>;
type TabsExtraProps<Tab = string> = TabsScopeProps & {
    native?: NativeValue<'mobile' | 'ios' | 'android'>;
    /** The value for the selected tab, if controlled */
    value?: string;
    /** The value of the tab to select by default, if uncontrolled */
    defaultValue?: Tab;
    /** A function called when a new tab is selected */
    onValueChange?: (value: Tab) => void;
    /**
     * The orientation the tabs are laid out.
     * Mainly so arrow navigation is done accordingly (left & right vs. up & down).
     * @defaultValue horizontal
     */
    orientation?: RovingFocusGroupProps['orientation'];
    /** The direction of navigation between tab triggers. */
    dir?: RovingFocusGroupProps['dir'];
    /**
     * Whether a tab is activated automatically or manually. Automatic activation is only
     * supported on web; native tabs always activate manually.
     * @defaultValue automatic
     */
    activationMode?: 'automatic' | 'manual';
};
export type TabsProps<Tab = string> = TabsFrameProps & TabsExtraProps<Tab>;
type TabsListExtraProps = TabsScopeProps & {
    /** Whether keyboard navigation loops after the first or last trigger. */
    loop?: boolean;
    /** Disables every trigger in the list. */
    disabled?: boolean;
};
export type TabsListProps = GetProps<typeof TabsListFrame> & TabsListExtraProps;
export type InteractionType = 'select' | 'focus' | 'hover';
export type TabLayout = LayoutRectangle;
export type TabsTriggerLayout = LayoutRectangle;
type TabsTabExtraProps = TabsScopeProps & {
    /** The value selected when this trigger is activated. */
    value: string;
    /** Reports the measured trigger rectangle for custom indicators. */
    onInteraction?: (type: InteractionType, layout: TabLayout | null) => void;
    /** Custom styles to apply while this trigger is selected. */
    activeStyle?: StylePiece;
    /** Theme to apply while this trigger is selected. */
    activeTheme?: string | null;
};
export type TabsTabProps = React.ComponentPropsWithoutRef<typeof TabsTabFrame> & TabsTabExtraProps;
type TabsContentExtraProps = TabsScopeProps & {
    /** The value that selects this content. */
    value: string;
    /** Mounts the content even when its value is not selected. */
    forceMount?: boolean;
};
export type TabsContentProps = GetProps<typeof TabsContentFrame> & TabsContentExtraProps;
export declare const TabsList: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "__scopeGroup" | keyof import("../../layout/group/index.js").GroupExtraProps> & import("../../layout/group/index.js").GroupExtraProps & {
    __scopeGroup?: import("../../../hooks/create-context/index.js").Scope;
}, "__scopeTabs" | "disabled" | "loop"> & TabsScopeProps & {
    /** Whether keyboard navigation loops after the first or last trigger. */
    loop?: boolean;
    /** Disables every trigger in the list. */
    disabled?: boolean;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<Omit<{}, "__scopeGroup" | keyof import("../../layout/group/index.js").GroupExtraProps>, "__scopeTabs" | "disabled" | "loop">, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const TabsTab: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "__scopeTabs" | "activeStyle" | "activeTheme" | "onInteraction" | "value"> & TabsScopeProps & {
    /** The value selected when this trigger is activated. */
    value: string;
    /** Reports the measured trigger rectangle for custom indicators. */
    onInteraction?: (type: InteractionType, layout: TabLayout | null) => void;
    /** Custom styles to apply while this trigger is selected. */
    activeStyle?: StylePiece;
    /** Theme to apply while this trigger is selected. */
    activeTheme?: string | null;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{
    disabled?: boolean | undefined;
}, "__scopeTabs" | "activeStyle" | "activeTheme" | "onInteraction" | "value">, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const TabsContent: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "__scopeTabs" | "forceMount" | "value"> & TabsScopeProps & {
    /** The value that selects this content. */
    value: string;
    /** Mounts the content even when its value is not selected. */
    forceMount?: boolean;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "__scopeTabs" | "forceMount" | "value">, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const Tabs: import("../../../styling/withStaticProperties.js").Combined<import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "__scopeTabs" | "activationMode" | "defaultValue" | "dir" | "native" | "onValueChange" | "orientation" | "value"> & TabsScopeProps & {
    native?: NativeValue<'mobile' | 'ios' | 'android'>;
    /** The value for the selected tab, if controlled */
    value?: string;
    /** The value of the tab to select by default, if uncontrolled */
    defaultValue?: string | undefined;
    /** A function called when a new tab is selected */
    onValueChange?: ((value: string) => void) | undefined;
    /**
     * The orientation the tabs are laid out.
     * Mainly so arrow navigation is done accordingly (left & right vs. up & down).
     * @defaultValue horizontal
     */
    orientation?: RovingFocusGroupProps['orientation'];
    /** The direction of navigation between tab triggers. */
    dir?: RovingFocusGroupProps['dir'];
    /**
     * Whether a tab is activated automatically or manually. Automatic activation is only
     * supported on web; native tabs always activate manually.
     * @defaultValue automatic
     */
    activationMode?: 'automatic' | 'manual';
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "__scopeTabs" | "activationMode" | "defaultValue" | "dir" | "native" | "onValueChange" | "orientation" | "value">, import("../../../styling/types/types.js").StaticConfigPublic>, {
    Frame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
    List: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "__scopeGroup" | keyof import("../../layout/group/index.js").GroupExtraProps> & import("../../layout/group/index.js").GroupExtraProps & {
        __scopeGroup?: import("../../../hooks/create-context/index.js").Scope;
    }, "__scopeTabs" | "disabled" | "loop"> & TabsScopeProps & {
        /** Whether keyboard navigation loops after the first or last trigger. */
        loop?: boolean;
        /** Disables every trigger in the list. */
        disabled?: boolean;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<Omit<{}, "__scopeGroup" | keyof import("../../layout/group/index.js").GroupExtraProps>, "__scopeTabs" | "disabled" | "loop">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Tab: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "__scopeTabs" | "activeStyle" | "activeTheme" | "onInteraction" | "value"> & TabsScopeProps & {
        /** The value selected when this trigger is activated. */
        value: string;
        /** Reports the measured trigger rectangle for custom indicators. */
        onInteraction?: (type: InteractionType, layout: TabLayout | null) => void;
        /** Custom styles to apply while this trigger is selected. */
        activeStyle?: StylePiece;
        /** Theme to apply while this trigger is selected. */
        activeTheme?: string | null;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{
        disabled?: boolean | undefined;
    }, "__scopeTabs" | "activeStyle" | "activeTheme" | "onInteraction" | "value">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Content: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "__scopeTabs" | "forceMount" | "value"> & TabsScopeProps & {
        /** The value that selects this content. */
        value: string;
        /** Mounts the content even when its value is not selected. */
        forceMount?: boolean;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "__scopeTabs" | "forceMount" | "value">, import("../../../styling/types/types.js").StaticConfigPublic>;
}>;
export {};
//# sourceMappingURL=tabs.parts.d.ts.map