import type * as BaseMenuTypes from '@thestralui/create-menu';
import { createBaseMenu } from '@thestralui/create-menu';
import { type ThestralUIElement, type ViewProps } from '@thestralui/web';
import React from 'react';
type Direction = 'ltr' | 'rtl';
export declare const CONTEXTMENU_CONTEXT = "ContextMenuContext";
type ScopedProps<P> = P & {
    scope?: string;
};
type BaseMenu = ReturnType<typeof createBaseMenu>['Menu'];
type ContextMenuOpenChangeEvent = {
    preventDefault(): void;
    defaultPrevented: boolean;
};
interface ContextMenuProps extends BaseMenuTypes.MenuProps {
    children?: React.ReactNode;
    defaultOpen?: boolean;
    onOpenChange?(open: boolean, event?: ContextMenuOpenChangeEvent): void;
    dir?: Direction;
    modal?: boolean;
}
interface ContextMenuTriggerProps extends ViewProps {
    action?: 'press' | 'longPress';
    disabled?: boolean;
}
type ContextMenuPortalProps = React.ComponentPropsWithoutRef<BaseMenu['Portal']>;
interface ContextMenuContentProps extends Omit<React.ComponentPropsWithoutRef<BaseMenu['Content']>, 'onEntryFocus' | 'side' | 'sideOffset' | 'align'> {
}
type ContextMenuGroupProps = React.ComponentPropsWithoutRef<BaseMenu['Group']>;
type ContextMenuItemProps = React.ComponentPropsWithoutRef<BaseMenu['Item']>;
type ContextMenuItemImageProps = React.ComponentPropsWithoutRef<BaseMenu['ItemImage']>;
type ContextMenuItemIconProps = React.ComponentPropsWithoutRef<BaseMenu['ItemIcon']>;
type ContextMenuCheckboxItemProps = React.ComponentPropsWithoutRef<BaseMenu['CheckboxItem']>;
type ContextMenuRadioGroupProps = React.ComponentPropsWithoutRef<BaseMenu['RadioGroup']>;
type ContextMenuRadioItemProps = React.ComponentPropsWithoutRef<BaseMenu['RadioItem']>;
type ContextMenuItemIndicatorProps = React.ComponentPropsWithoutRef<BaseMenu['ItemIndicator']>;
type ContextMenuSeparatorProps = React.ComponentPropsWithoutRef<BaseMenu['Separator']>;
type ContextMenuArrowProps = React.ComponentPropsWithoutRef<BaseMenu['Arrow']>;
interface ContextMenuSubProps extends BaseMenuTypes.MenuSubProps {
    children?: React.ReactNode;
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?(open: boolean): void;
}
type ContextMenuSubTriggerProps = React.ComponentPropsWithoutRef<BaseMenu['SubTrigger']>;
type ContextMenuSubContentProps = React.ComponentPropsWithoutRef<BaseMenu['SubContent']>;
export declare function createNonNativeContextMenu(): import("@thestralui/web").Combined<{
    (props: ScopedProps<ContextMenuProps>): React.JSX.Element;
    displayName: string;
}, {
    Root: {
        (props: ScopedProps<ContextMenuProps>): React.JSX.Element;
        displayName: string;
    };
    Trigger: import("@thestralui/web").ThestralUIComponent<Omit<ViewProps, "scope" | keyof ContextMenuTriggerProps> & ContextMenuTriggerProps & {
        scope?: string;
    }, ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, "scope" | keyof ContextMenuTriggerProps> & ContextMenuTriggerProps & {
        scope?: string;
    }, import("@thestralui/web").StackStyleBase, Omit<{}, "scope" | keyof ContextMenuTriggerProps>, {}>;
    Portal: {
        (props: ScopedProps<ContextMenuPortalProps>): React.JSX.Element;
        displayName: string;
    };
    Content: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, ThestralUIElement, Omit<Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, keyof BaseMenuTypes.MenuContentProps> & BaseMenuTypes.MenuContentProps & {
        scope?: string;
    }, keyof ContextMenuContentProps> & ContextMenuContentProps & {
        scope?: string;
    }, import("@thestralui/web").StackStyleBase, Omit<Omit<{}, keyof BaseMenuTypes.MenuContentProps>, keyof ContextMenuContentProps>, import("@thestralui/web").StaticConfigPublic>;
    Group: import("@thestralui/web").ThestralUIComponent<Omit<ViewProps, keyof BaseMenuTypes.MenuGroupProps> & BaseMenuTypes.MenuGroupProps, ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, keyof BaseMenuTypes.MenuGroupProps> & BaseMenuTypes.MenuGroupProps, import("@thestralui/web").StackStyleBase, Omit<{}, keyof BaseMenuTypes.MenuGroupProps>, {}>;
    Label: import("@thestralui/web").ThestralUIComponent<Omit<import("@thestralui/web").TextProps, keyof BaseMenuTypes.MenuLabelProps> & BaseMenuTypes.MenuLabelProps, import("@thestralui/web").ThestralUITextElement, Omit<import("@thestralui/web").TextNonStyleProps, keyof BaseMenuTypes.MenuLabelProps> & BaseMenuTypes.MenuLabelProps, import("@thestralui/web").TextStylePropsBase, Omit<{}, keyof BaseMenuTypes.MenuLabelProps>, {}>;
    Item: import("@thestralui/compose-refs").RefComponent<ThestralUIElement, ScopedProps<Omit<Omit<ViewProps, "scope" | keyof BaseMenuTypes.MenuItemProps> & BaseMenuTypes.MenuItemProps & {
        scope?: string;
    } & {
        ref?: React.Ref<ThestralUIElement> | undefined;
    }, "ref">>>;
    CheckboxItem: import("@thestralui/compose-refs").RefComponent<ThestralUIElement, ScopedProps<Omit<Omit<ViewProps, "scope" | keyof BaseMenuTypes.MenuCheckboxItemProps> & BaseMenuTypes.MenuCheckboxItemProps & {
        scope?: string;
    } & {
        ref?: React.Ref<ThestralUIElement> | undefined;
    }, "ref">>>;
    RadioGroup: import("@thestralui/compose-refs").RefComponent<import("@thestralui/react-native-types").ViewInstance | (HTMLElement & import("@thestralui/web").ThestralUIElementMethods), ScopedProps<Omit<Omit<ViewProps, "scope" | keyof BaseMenuTypes.MenuRadioGroupProps> & BaseMenuTypes.MenuRadioGroupProps & {
        scope?: string;
    } & {
        ref?: React.Ref<ThestralUIElement> | undefined;
    }, "ref">>>;
    RadioItem: import("@thestralui/compose-refs").RefComponent<ThestralUIElement, ScopedProps<Omit<Omit<ViewProps, "scope" | keyof BaseMenuTypes.MenuRadioItemProps> & BaseMenuTypes.MenuRadioItemProps & {
        scope?: string;
    } & {
        ref?: React.Ref<ThestralUIElement> | undefined;
    }, "ref">>>;
    ItemIndicator: import("@thestralui/web").ThestralUIComponent<Omit<Omit<ViewProps, "scope" | keyof BaseMenuTypes.MenuItemIndicatorProps> & BaseMenuTypes.MenuItemIndicatorProps & {
        scope?: string;
    }, "scope" | keyof BaseMenuTypes.MenuItemIndicatorProps> & Omit<Omit<ViewProps, "scope" | keyof BaseMenuTypes.MenuItemIndicatorProps> & BaseMenuTypes.MenuItemIndicatorProps & {
        scope?: string;
    } & {
        ref?: React.Ref<ThestralUIElement> | undefined;
    }, "ref"> & {
        scope?: string;
    }, ThestralUIElement, Omit<Omit<import("@thestralui/web").StackNonStyleProps, "scope" | keyof BaseMenuTypes.MenuItemIndicatorProps> & BaseMenuTypes.MenuItemIndicatorProps & {
        scope?: string;
    }, "scope" | keyof BaseMenuTypes.MenuItemIndicatorProps> & Omit<Omit<ViewProps, "scope" | keyof BaseMenuTypes.MenuItemIndicatorProps> & BaseMenuTypes.MenuItemIndicatorProps & {
        scope?: string;
    } & {
        ref?: React.Ref<ThestralUIElement> | undefined;
    }, "ref"> & {
        scope?: string;
    }, import("@thestralui/web").StackStyleBase, Omit<Omit<{}, "scope" | keyof BaseMenuTypes.MenuItemIndicatorProps>, "scope" | keyof BaseMenuTypes.MenuItemIndicatorProps>, {}>;
    Separator: import("@thestralui/web").ThestralUIComponent<Omit<ViewProps, keyof BaseMenuTypes.MenuSeparatorProps> & BaseMenuTypes.MenuSeparatorProps, ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, keyof BaseMenuTypes.MenuSeparatorProps> & BaseMenuTypes.MenuSeparatorProps, import("@thestralui/web").StackStyleBase, Omit<{}, keyof BaseMenuTypes.MenuSeparatorProps>, {}>;
    Arrow: import("@thestralui/compose-refs").RefComponent<ThestralUIElement, ScopedProps<Omit<Omit<import("@thestralui/web").StackNonStyleProps & import("@thestralui/web").WithThemeValues<Omit<import("@thestralui/web").StackStyleBase, never>> & import("@thestralui/web").WithFlatVariantValues<{}> & import("@thestralui/web").WithShorthands<import("@thestralui/web").WithThemeValues<import("@thestralui/web").StackStyleBase>> & import("@thestralui/popper").PopperArrowExtraProps & import("@thestralui/compose-refs").RefProp<ThestralUIElement>, "ref"> & import("@thestralui/compose-refs").RefProp<ThestralUIElement>, "ref">>>;
    Sub: {
        (props: ScopedProps<ContextMenuSubProps>): React.JSX.Element;
        displayName: string;
    };
    SubTrigger: import("@thestralui/web").ThestralUIComponent<Omit<ViewProps, "scope" | keyof BaseMenuTypes.MenuSubTriggerProps> & Omit<BaseMenuTypes.MenuSubTriggerProps & {
        scope?: string;
    } & import("@thestralui/compose-refs").RefProp<ThestralUIElement>, "ref"> & {
        scope?: string;
    }, ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, "scope" | keyof BaseMenuTypes.MenuSubTriggerProps> & Omit<BaseMenuTypes.MenuSubTriggerProps & {
        scope?: string;
    } & import("@thestralui/compose-refs").RefProp<ThestralUIElement>, "ref"> & {
        scope?: string;
    }, import("@thestralui/web").StackStyleBase, Omit<{}, "scope" | keyof BaseMenuTypes.MenuSubTriggerProps>, {}>;
    SubContent: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, ThestralUIElement, Omit<Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, keyof BaseMenuTypes.MenuSubContentProps> & BaseMenuTypes.MenuSubContentProps & {
        scope?: string;
    }, "download" | "onLayout" | "onMoveShouldSetResponder" | "onMoveShouldSetResponderCapture" | "onResponderEnd" | "onResponderGrant" | "onResponderMove" | "onResponderReject" | "onResponderRelease" | "onResponderStart" | "onResponderTerminate" | "onResponderTerminationRequest" | "onScrollShouldSetResponder" | "onScrollShouldSetResponderCapture" | "onSelectionChangeShouldSetResponder" | "onSelectionChangeShouldSetResponderCapture" | "onStartShouldSetResponder" | "onStartShouldSetResponderCapture" | "rel" | keyof BaseMenuTypes.MenuSubContentProps> & Omit<Omit<Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, keyof BaseMenuTypes.MenuSubContentProps> & BaseMenuTypes.MenuSubContentProps & {
        scope?: string;
    }, never> & Omit<import("@thestralui/web").WithThemeValues<Omit<import("@thestralui/web").StackStyleBase, never>> & import("@thestralui/web").WithFlatVariantValues<Omit<{}, keyof BaseMenuTypes.MenuSubContentProps>> & import("@thestralui/web").WithShorthands<import("@thestralui/web").WithThemeValues<import("@thestralui/web").StackStyleBase>>, "download" | "onLayout" | "onMoveShouldSetResponder" | "onMoveShouldSetResponderCapture" | "onResponderEnd" | "onResponderGrant" | "onResponderMove" | "onResponderReject" | "onResponderRelease" | "onResponderStart" | "onResponderTerminate" | "onResponderTerminationRequest" | "onScrollShouldSetResponder" | "onScrollShouldSetResponderCapture" | "onSelectionChangeShouldSetResponder" | "onSelectionChangeShouldSetResponderCapture" | "onStartShouldSetResponder" | "onStartShouldSetResponderCapture" | "rel" | keyof BaseMenuTypes.MenuSubContentProps> & {
        ref?: React.Ref<ThestralUIElement> | undefined;
    }, "ref"> & {
        scope?: string;
    }, import("@thestralui/web").StackStyleBase, Omit<Omit<{}, keyof BaseMenuTypes.MenuSubContentProps>, "download" | "onLayout" | "onMoveShouldSetResponder" | "onMoveShouldSetResponderCapture" | "onResponderEnd" | "onResponderGrant" | "onResponderMove" | "onResponderReject" | "onResponderRelease" | "onResponderStart" | "onResponderTerminate" | "onResponderTerminationRequest" | "onScrollShouldSetResponder" | "onScrollShouldSetResponderCapture" | "onSelectionChangeShouldSetResponder" | "onSelectionChangeShouldSetResponderCapture" | "onStartShouldSetResponder" | "onStartShouldSetResponderCapture" | "rel" | keyof BaseMenuTypes.MenuSubContentProps>, import("@thestralui/web").StaticConfigPublic>;
    ItemTitle: import("@thestralui/web").ThestralUIComponent<Omit<import("@thestralui/web").TextProps, keyof BaseMenuTypes.MenuItemTitleProps> & BaseMenuTypes.MenuItemTitleProps, import("@thestralui/web").ThestralUITextElement, Omit<import("@thestralui/web").TextNonStyleProps, keyof BaseMenuTypes.MenuItemTitleProps> & BaseMenuTypes.MenuItemTitleProps, import("@thestralui/web").TextStylePropsBase, Omit<{}, keyof BaseMenuTypes.MenuItemTitleProps>, {}>;
    ItemSubtitle: import("@thestralui/web").ThestralUIComponent<Omit<import("@thestralui/web").TextProps, keyof BaseMenuTypes.MenuItemSubTitleProps> & BaseMenuTypes.MenuItemSubTitleProps, import("@thestralui/web").ThestralUITextElement, Omit<import("@thestralui/web").TextNonStyleProps, keyof BaseMenuTypes.MenuItemSubTitleProps> & BaseMenuTypes.MenuItemSubTitleProps, import("@thestralui/web").TextStylePropsBase, Omit<{}, keyof BaseMenuTypes.MenuItemSubTitleProps>, {}>;
    ItemIcon: import("@thestralui/web").ThestralUIComponent<Omit<ViewProps, keyof import("@thestralui/web").StackNonStyleProps | keyof import("@thestralui/web").StackStyleBase> & import("@thestralui/web").StackNonStyleProps & import("@thestralui/web").WithThemeValues<Omit<import("@thestralui/web").StackStyleBase, never>> & import("@thestralui/web").WithFlatVariantValues<{}> & import("@thestralui/web").WithShorthands<import("@thestralui/web").WithThemeValues<import("@thestralui/web").StackStyleBase>>, ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, keyof import("@thestralui/web").StackNonStyleProps | keyof import("@thestralui/web").StackStyleBase> & import("@thestralui/web").StackNonStyleProps & import("@thestralui/web").WithThemeValues<Omit<import("@thestralui/web").StackStyleBase, never>> & import("@thestralui/web").WithFlatVariantValues<{}> & import("@thestralui/web").WithShorthands<import("@thestralui/web").WithThemeValues<import("@thestralui/web").StackStyleBase>>, import("@thestralui/web").StackStyleBase, Omit<{}, keyof import("@thestralui/web").StackNonStyleProps | keyof import("@thestralui/web").StackStyleBase>, {}>;
    ItemImage: import("@thestralui/compose-refs").RefComponent<ThestralUIElement, import("@thestralui/image").ImageProps>;
    Preview: () => null;
}>;
export type { ContextMenuArrowProps, ContextMenuCheckboxItemProps, ContextMenuOpenChangeEvent, ContextMenuContentProps, ContextMenuGroupProps, ContextMenuItemIconProps, ContextMenuItemImageProps, ContextMenuItemIndicatorProps, ContextMenuItemProps, ContextMenuPortalProps, ContextMenuProps, ContextMenuRadioGroupProps, ContextMenuRadioItemProps, ContextMenuSeparatorProps, ContextMenuSubContentProps, ContextMenuSubProps, ContextMenuSubTriggerProps, ContextMenuTriggerProps, };
//# sourceMappingURL=createNonNativeContextMenu.d.ts.map