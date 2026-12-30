import type * as BaseMenuTypes from './create-menu.js';
import { createBaseMenu } from './create-menu.js';
import { type ThestralUIElement } from '../../../styling/types/types.js';
import { type ViewProps } from '../../../styling/View.js';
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
export declare function createNonNativeContextMenu(): import("../../../styling/withStaticProperties.js").Combined<{
    (props: ScopedProps<ContextMenuProps>): React.JSX.Element;
    displayName: string;
}, {
    Root: {
        (props: ScopedProps<ContextMenuProps>): React.JSX.Element;
        displayName: string;
    };
    Trigger: import("../../../styling/types/types.js").ThestralUIComponent<Omit<ViewProps, "scope" | keyof ContextMenuTriggerProps> & ContextMenuTriggerProps & {
        scope?: string;
    }, ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps, "scope" | keyof ContextMenuTriggerProps> & ContextMenuTriggerProps & {
        scope?: string;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope" | keyof ContextMenuTriggerProps>, {}>;
    Portal: {
        (props: ScopedProps<ContextMenuPortalProps>): React.JSX.Element;
        displayName: string;
    };
    Content: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, keyof BaseMenuTypes.MenuContentProps> & BaseMenuTypes.MenuContentProps & {
        scope?: string;
    }, keyof ContextMenuContentProps> & ContextMenuContentProps & {
        scope?: string;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<Omit<{}, keyof BaseMenuTypes.MenuContentProps>, keyof ContextMenuContentProps>, import("../../../styling/types/types.js").StaticConfigPublic>;
    Group: import("../../../styling/types/types.js").ThestralUIComponent<Omit<ViewProps, keyof BaseMenuTypes.MenuGroupProps> & BaseMenuTypes.MenuGroupProps, ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps, keyof BaseMenuTypes.MenuGroupProps> & BaseMenuTypes.MenuGroupProps, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, keyof BaseMenuTypes.MenuGroupProps>, {}>;
    Label: import("../../../styling/types/types.js").ThestralUIComponent<Omit<import("../../../styling/types/types.js").TextProps, keyof BaseMenuTypes.MenuLabelProps> & BaseMenuTypes.MenuLabelProps, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps, keyof BaseMenuTypes.MenuLabelProps> & BaseMenuTypes.MenuLabelProps, import("../../../styling/types/types.js").TextStylePropsBase, Omit<{}, keyof BaseMenuTypes.MenuLabelProps>, {}>;
    Item: import("../../../runtime/refs/index.js").RefComponent<ThestralUIElement, ScopedProps<Omit<Omit<ViewProps, "scope" | keyof BaseMenuTypes.MenuItemProps> & BaseMenuTypes.MenuItemProps & {
        scope?: string;
    } & {
        ref?: React.Ref<ThestralUIElement> | undefined;
    }, "ref">>>;
    CheckboxItem: import("../../../runtime/refs/index.js").RefComponent<ThestralUIElement, ScopedProps<Omit<Omit<ViewProps, "scope" | keyof BaseMenuTypes.MenuCheckboxItemProps> & BaseMenuTypes.MenuCheckboxItemProps & {
        scope?: string;
    } & {
        ref?: React.Ref<ThestralUIElement> | undefined;
    }, "ref">>>;
    RadioGroup: import("../../../runtime/refs/index.js").RefComponent<ThestralUIElement, ScopedProps<Omit<Omit<ViewProps, "scope" | keyof BaseMenuTypes.MenuRadioGroupProps> & BaseMenuTypes.MenuRadioGroupProps & {
        scope?: string;
    } & {
        ref?: React.Ref<ThestralUIElement> | undefined;
    }, "ref">>>;
    RadioItem: import("../../../runtime/refs/index.js").RefComponent<ThestralUIElement, ScopedProps<Omit<Omit<ViewProps, "scope" | keyof BaseMenuTypes.MenuRadioItemProps> & BaseMenuTypes.MenuRadioItemProps & {
        scope?: string;
    } & {
        ref?: React.Ref<ThestralUIElement> | undefined;
    }, "ref">>>;
    ItemIndicator: import("../../../styling/types/types.js").ThestralUIComponent<Omit<Omit<ViewProps, "scope" | keyof BaseMenuTypes.MenuItemIndicatorProps> & BaseMenuTypes.MenuItemIndicatorProps & {
        scope?: string;
    }, "scope" | keyof BaseMenuTypes.MenuItemIndicatorProps> & Omit<Omit<ViewProps, "scope" | keyof BaseMenuTypes.MenuItemIndicatorProps> & BaseMenuTypes.MenuItemIndicatorProps & {
        scope?: string;
    } & {
        ref?: React.Ref<ThestralUIElement> | undefined;
    }, "ref"> & {
        scope?: string;
    }, ThestralUIElement, Omit<Omit<import("../../../styling/types/types.js").StackNonStyleProps, "scope" | keyof BaseMenuTypes.MenuItemIndicatorProps> & BaseMenuTypes.MenuItemIndicatorProps & {
        scope?: string;
    }, "scope" | keyof BaseMenuTypes.MenuItemIndicatorProps> & Omit<Omit<ViewProps, "scope" | keyof BaseMenuTypes.MenuItemIndicatorProps> & BaseMenuTypes.MenuItemIndicatorProps & {
        scope?: string;
    } & {
        ref?: React.Ref<ThestralUIElement> | undefined;
    }, "ref"> & {
        scope?: string;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<Omit<{}, "scope" | keyof BaseMenuTypes.MenuItemIndicatorProps>, "scope" | keyof BaseMenuTypes.MenuItemIndicatorProps>, {}>;
    Separator: import("../../../styling/types/types.js").ThestralUIComponent<Omit<ViewProps, keyof BaseMenuTypes.MenuSeparatorProps> & BaseMenuTypes.MenuSeparatorProps, ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps, keyof BaseMenuTypes.MenuSeparatorProps> & BaseMenuTypes.MenuSeparatorProps, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, keyof BaseMenuTypes.MenuSeparatorProps>, {}>;
    Arrow: import("../../../runtime/refs/index.js").RefComponent<ThestralUIElement, ScopedProps<Omit<Omit<import("../../../styling/types/types.js").StackNonStyleProps & import("../../../styling/types/types.js").WithThemeValues<Omit<import("../../../styling/types/types.js").StackStyleBase, never>> & import("../../../styling/types/types.js").WithFlatVariantValues<{}> & import("../../../styling/types/types.js").WithShorthands<import("../../../styling/types/types.js").WithThemeValues<import("../../../styling/types/types.js").StackStyleBase>> & import("../../../behaviors/positioning/Popper.js").PopperArrowExtraProps & import("../../../runtime/refs/index.js").RefProp<ThestralUIElement>, "ref"> & import("../../../runtime/refs/index.js").RefProp<ThestralUIElement>, "ref">>>;
    Sub: {
        (props: ScopedProps<ContextMenuSubProps>): React.JSX.Element;
        displayName: string;
    };
    SubTrigger: import("../../../styling/types/types.js").ThestralUIComponent<Omit<ViewProps, "scope" | keyof BaseMenuTypes.MenuSubTriggerProps> & Omit<BaseMenuTypes.MenuSubTriggerProps & {
        scope?: string;
    } & import("../../../runtime/refs/index.js").RefProp<ThestralUIElement>, "ref"> & {
        scope?: string;
    }, ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps, "scope" | keyof BaseMenuTypes.MenuSubTriggerProps> & Omit<BaseMenuTypes.MenuSubTriggerProps & {
        scope?: string;
    } & import("../../../runtime/refs/index.js").RefProp<ThestralUIElement>, "ref"> & {
        scope?: string;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope" | keyof BaseMenuTypes.MenuSubTriggerProps>, {}>;
    SubContent: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, keyof BaseMenuTypes.MenuSubContentProps> & BaseMenuTypes.MenuSubContentProps & {
        scope?: string;
    }, keyof BaseMenuTypes.MenuSubContentProps | keyof import("../../../styling/types/RNExclusiveTypes.js").RNViewProps> & Omit<Omit<Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, keyof BaseMenuTypes.MenuSubContentProps> & BaseMenuTypes.MenuSubContentProps & {
        scope?: string;
    }, never> & Omit<import("../../../styling/types/types.js").WithThemeValues<Omit<import("../../../styling/types/types.js").StackStyleBase, never>> & import("../../../styling/types/types.js").WithFlatVariantValues<Omit<{}, keyof BaseMenuTypes.MenuSubContentProps>> & import("../../../styling/types/types.js").WithShorthands<import("../../../styling/types/types.js").WithThemeValues<import("../../../styling/types/types.js").StackStyleBase>>, keyof BaseMenuTypes.MenuSubContentProps | keyof import("../../../styling/types/RNExclusiveTypes.js").RNViewProps> & {
        ref?: React.Ref<ThestralUIElement> | undefined;
    }, "ref"> & {
        scope?: string;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<Omit<{}, keyof BaseMenuTypes.MenuSubContentProps>, keyof BaseMenuTypes.MenuSubContentProps | keyof import("../../../styling/types/RNExclusiveTypes.js").RNViewProps>, import("../../../styling/types/types.js").StaticConfigPublic>;
    ItemTitle: import("../../../styling/types/types.js").ThestralUIComponent<Omit<import("../../../styling/types/types.js").TextProps, keyof BaseMenuTypes.MenuItemTitleProps> & BaseMenuTypes.MenuItemTitleProps, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps, keyof BaseMenuTypes.MenuItemTitleProps> & BaseMenuTypes.MenuItemTitleProps, import("../../../styling/types/types.js").TextStylePropsBase, Omit<{}, keyof BaseMenuTypes.MenuItemTitleProps>, {}>;
    ItemSubtitle: import("../../../styling/types/types.js").ThestralUIComponent<Omit<import("../../../styling/types/types.js").TextProps, keyof BaseMenuTypes.MenuItemSubTitleProps> & BaseMenuTypes.MenuItemSubTitleProps, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps, keyof BaseMenuTypes.MenuItemSubTitleProps> & BaseMenuTypes.MenuItemSubTitleProps, import("../../../styling/types/types.js").TextStylePropsBase, Omit<{}, keyof BaseMenuTypes.MenuItemSubTitleProps>, {}>;
    ItemIcon: import("../../../styling/types/types.js").ThestralUIComponent<Omit<ViewProps, keyof import("../../../styling/types/types.js").StackNonStyleProps | keyof import("../../../styling/types/types.js").StackStyleBase> & import("../../../styling/types/types.js").StackNonStyleProps & import("../../../styling/types/types.js").WithThemeValues<Omit<import("../../../styling/types/types.js").StackStyleBase, never>> & import("../../../styling/types/types.js").WithFlatVariantValues<{}> & import("../../../styling/types/types.js").WithShorthands<import("../../../styling/types/types.js").WithThemeValues<import("../../../styling/types/types.js").StackStyleBase>>, ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps, keyof import("../../../styling/types/types.js").StackNonStyleProps | keyof import("../../../styling/types/types.js").StackStyleBase> & import("../../../styling/types/types.js").StackNonStyleProps & import("../../../styling/types/types.js").WithThemeValues<Omit<import("../../../styling/types/types.js").StackStyleBase, never>> & import("../../../styling/types/types.js").WithFlatVariantValues<{}> & import("../../../styling/types/types.js").WithShorthands<import("../../../styling/types/types.js").WithThemeValues<import("../../../styling/types/types.js").StackStyleBase>>, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, keyof import("../../../styling/types/types.js").StackNonStyleProps | keyof import("../../../styling/types/types.js").StackStyleBase>, {}>;
    ItemImage: import("../../../runtime/refs/index.js").RefComponent<ThestralUIElement, import("../../media/image/index.js").ImageProps>;
    Preview: () => null;
}>;
export type { ContextMenuArrowProps, ContextMenuCheckboxItemProps, ContextMenuOpenChangeEvent, ContextMenuContentProps, ContextMenuGroupProps, ContextMenuItemIconProps, ContextMenuItemImageProps, ContextMenuItemIndicatorProps, ContextMenuItemProps, ContextMenuPortalProps, ContextMenuProps, ContextMenuRadioGroupProps, ContextMenuRadioItemProps, ContextMenuSeparatorProps, ContextMenuSubContentProps, ContextMenuSubProps, ContextMenuSubTriggerProps, ContextMenuTriggerProps, };
//# sourceMappingURL=create-non-native-context-menu.d.ts.map