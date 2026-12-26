import type * as BaseMenuTypes from '@thestralui/create-menu';
import { type MenuArrowProps as BaseMenuArrowProps, type MenuCheckboxItemProps as BaseMenuCheckboxItemProps, type MenuContentProps as BaseMenuContentProps, type MenuGroupProps as BaseMenuGroupProps, type MenuItemIndicatorProps as BaseMenuItemIndicatorProps, type MenuItemProps as BaseMenuItemProps, type MenuLabelProps as BaseMenuLabelProps, type MenuPortalProps as BaseMenuPortalProps, type MenuRadioGroupProps as BaseMenuRadioGroupProps, type MenuRadioItemProps as BaseMenuRadioItemProps, type MenuSeparatorProps as BaseMenuSeparatorProps, type MenuSubContentProps as BaseMenuSubContentProps, type MenuSubTriggerProps as BaseMenuSubTriggerProps } from '@thestralui/create-menu';
import { type ScrollViewProps } from '@thestralui/scroll-view';
import { type ThestralUIElement, type ViewProps } from '@thestralui/web';
import * as React from 'react';
type Direction = 'ltr' | 'rtl';
export declare const DROPDOWN_MENU_CONTEXT = "MenuContext";
type ScopedProps<P> = P & {
    scope?: string;
};
type MenuTriggerGroupProps = ViewProps & {
    dir?: Direction;
};
interface MenuProps extends BaseMenuTypes.MenuProps {
    children?: React.ReactNode;
    dir?: Direction;
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?(open: boolean): void;
    modal?: boolean;
}
interface MenuTriggerProps extends ViewProps {
    action?: 'press' | 'longPress';
    /** @deprecated misspelled, use `onKeyDown` (this alias is honored when `onKeyDown` is absent) */
    onKeydown?(event: React.KeyboardEvent): void;
}
type MenuPortalProps = BaseMenuPortalProps;
interface MenuContentProps extends Omit<BaseMenuContentProps, 'onEntryFocus'> {
}
type MenuGroupProps = BaseMenuGroupProps;
type MenuLabelProps = BaseMenuLabelProps;
type MenuItemProps = BaseMenuItemProps;
type MenuCheckboxItemProps = BaseMenuCheckboxItemProps;
type MenuRadioGroupProps = BaseMenuRadioGroupProps;
type MenuRadioItemProps = BaseMenuRadioItemProps;
type MenuItemIndicatorProps = BaseMenuItemIndicatorProps;
type MenuArrowProps = BaseMenuArrowProps;
type MenuSubProps = BaseMenuTypes.MenuSubProps & {
    children?: React.ReactNode;
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?(open: boolean): void;
};
type MenuSubTriggerProps = BaseMenuSubTriggerProps;
type MenuSubContentProps = BaseMenuSubContentProps;
type MenuScrollViewProps = ScrollViewProps;
export declare function createNonNativeMenu(): import("@thestralui/web").Combined<{
    (props: ScopedProps<MenuProps>): React.JSX.Element;
    displayName: string;
}, {
    Root: {
        (props: ScopedProps<MenuProps>): React.JSX.Element;
        displayName: string;
    };
    Trigger: import("@thestralui/web").ThestralUIComponent<Omit<ViewProps, "scope" | keyof MenuTriggerProps> & MenuTriggerProps & {
        scope?: string;
    }, ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, "scope" | keyof MenuTriggerProps> & MenuTriggerProps & {
        scope?: string;
    }, import("@thestralui/web").StackStyleBase, Omit<{}, "scope" | keyof MenuTriggerProps>, {}>;
    TriggerGroup: import("@thestralui/web").ThestralUIComponent<Omit<ViewProps, "dir" | keyof import("@thestralui/web").StackNonStyleProps | keyof import("@thestralui/web").StackStyleBase> & import("@thestralui/web").StackNonStyleProps & import("@thestralui/web").WithThemeValues<Omit<import("@thestralui/web").StackStyleBase, never>> & import("@thestralui/web").WithFlatVariantValues<{}> & import("@thestralui/web").WithShorthands<import("@thestralui/web").WithThemeValues<import("@thestralui/web").StackStyleBase>> & {
        dir?: Direction;
    }, ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, "dir" | keyof import("@thestralui/web").StackNonStyleProps | keyof import("@thestralui/web").StackStyleBase> & import("@thestralui/web").StackNonStyleProps & import("@thestralui/web").WithThemeValues<Omit<import("@thestralui/web").StackStyleBase, never>> & import("@thestralui/web").WithFlatVariantValues<{}> & import("@thestralui/web").WithShorthands<import("@thestralui/web").WithThemeValues<import("@thestralui/web").StackStyleBase>> & {
        dir?: Direction;
    }, import("@thestralui/web").StackStyleBase, Omit<{}, "dir" | keyof import("@thestralui/web").StackNonStyleProps | keyof import("@thestralui/web").StackStyleBase>, {}>;
    Portal: {
        (props: ScopedProps<MenuPortalProps>): React.JSX.Element;
        displayName: string;
    };
    Content: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, ThestralUIElement, Omit<Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, keyof BaseMenuContentProps> & BaseMenuContentProps & {
        scope?: string;
    }, keyof MenuContentProps> & MenuContentProps & {
        scope?: string;
    }, import("@thestralui/web").StackStyleBase, Omit<Omit<{}, keyof BaseMenuContentProps>, keyof MenuContentProps>, import("@thestralui/web").StaticConfigPublic>;
    Group: import("@thestralui/web").ThestralUIComponent<Omit<ViewProps, keyof BaseMenuGroupProps> & BaseMenuGroupProps, ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, keyof BaseMenuGroupProps> & BaseMenuGroupProps, import("@thestralui/web").StackStyleBase, Omit<{}, keyof BaseMenuGroupProps>, {}>;
    Label: import("@thestralui/web").ThestralUIComponent<Omit<import("@thestralui/web").TextProps, keyof BaseMenuLabelProps> & BaseMenuLabelProps, import("@thestralui/web").ThestralUITextElement, Omit<import("@thestralui/web").TextNonStyleProps, keyof BaseMenuLabelProps> & BaseMenuLabelProps, import("@thestralui/web").TextStylePropsBase, Omit<{}, keyof BaseMenuLabelProps>, {}>;
    Item: import("@thestralui/web").ThestralUIComponent<Omit<ViewProps, "scope" | keyof BaseMenuItemProps> & BaseMenuItemProps & {
        scope?: string;
    }, ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, "scope" | keyof BaseMenuItemProps> & BaseMenuItemProps & {
        scope?: string;
    }, import("@thestralui/web").StackStyleBase, Omit<{}, "scope" | keyof BaseMenuItemProps>, {}>;
    CheckboxItem: import("@thestralui/web").ThestralUIComponent<Omit<ViewProps, "scope" | keyof BaseMenuCheckboxItemProps> & BaseMenuCheckboxItemProps & {
        scope?: string;
    }, ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, "scope" | keyof BaseMenuCheckboxItemProps> & BaseMenuCheckboxItemProps & {
        scope?: string;
    }, import("@thestralui/web").StackStyleBase, Omit<{}, "scope" | keyof BaseMenuCheckboxItemProps>, {}>;
    RadioGroup: import("@thestralui/web").ThestralUIComponent<Omit<ViewProps, "scope" | keyof BaseMenuRadioGroupProps> & BaseMenuRadioGroupProps & {
        scope?: string;
    }, ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, "scope" | keyof BaseMenuRadioGroupProps> & BaseMenuRadioGroupProps & {
        scope?: string;
    }, import("@thestralui/web").StackStyleBase, Omit<{}, "scope" | keyof BaseMenuRadioGroupProps>, {}>;
    RadioItem: import("@thestralui/web").ThestralUIComponent<Omit<ViewProps, "scope" | keyof BaseMenuRadioItemProps> & BaseMenuRadioItemProps & {
        scope?: string;
    }, ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, "scope" | keyof BaseMenuRadioItemProps> & BaseMenuRadioItemProps & {
        scope?: string;
    }, import("@thestralui/web").StackStyleBase, Omit<{}, "scope" | keyof BaseMenuRadioItemProps>, {}>;
    ItemIndicator: import("@thestralui/web").ThestralUIComponent<Omit<ViewProps, "scope" | keyof BaseMenuItemIndicatorProps> & BaseMenuItemIndicatorProps & {
        scope?: string;
    }, ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, "scope" | keyof BaseMenuItemIndicatorProps> & BaseMenuItemIndicatorProps & {
        scope?: string;
    }, import("@thestralui/web").StackStyleBase, Omit<{}, "scope" | keyof BaseMenuItemIndicatorProps>, {}>;
    Separator: import("@thestralui/web").ThestralUIComponent<Omit<ViewProps, keyof BaseMenuSeparatorProps> & BaseMenuSeparatorProps, ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, keyof BaseMenuSeparatorProps> & BaseMenuSeparatorProps, import("@thestralui/web").StackStyleBase, Omit<{}, keyof BaseMenuSeparatorProps>, {}>;
    Arrow: import("@thestralui/web").RefComponent<ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps & import("@thestralui/web").WithThemeValues<Omit<import("@thestralui/web").StackStyleBase, never>> & import("@thestralui/web").WithFlatVariantValues<{}> & import("@thestralui/web").WithShorthands<import("@thestralui/web").WithThemeValues<import("@thestralui/web").StackStyleBase>> & import("@thestralui/popper").PopperArrowExtraProps & import("@thestralui/web").RefProp<ThestralUIElement>, "ref">>;
    Sub: {
        (props: ScopedProps<MenuSubProps>): React.JSX.Element;
        displayName: string;
    };
    SubTrigger: import("@thestralui/web").RefComponent<ThestralUIElement, BaseMenuSubTriggerProps & {
        scope?: string;
    }>;
    SubContent: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, ThestralUIElement, Omit<Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, keyof BaseMenuSubContentProps> & BaseMenuSubContentProps & {
        scope?: string;
    }, keyof BaseMenuSubContentProps> & BaseMenuSubContentProps & {
        scope?: string;
    }, import("@thestralui/web").StackStyleBase, Omit<Omit<{}, keyof BaseMenuSubContentProps>, keyof BaseMenuSubContentProps>, import("@thestralui/web").StaticConfigPublic>;
    ItemTitle: import("@thestralui/web").ThestralUIComponent<Omit<import("@thestralui/web").TextProps, keyof BaseMenuTypes.MenuItemTitleProps> & BaseMenuTypes.MenuItemTitleProps, import("@thestralui/web").ThestralUITextElement, Omit<import("@thestralui/web").TextNonStyleProps, keyof BaseMenuTypes.MenuItemTitleProps> & BaseMenuTypes.MenuItemTitleProps, import("@thestralui/web").TextStylePropsBase, Omit<{}, keyof BaseMenuTypes.MenuItemTitleProps>, {}>;
    ItemSubtitle: import("@thestralui/web").ThestralUIComponent<Omit<import("@thestralui/web").TextProps, keyof BaseMenuTypes.MenuItemSubTitleProps> & BaseMenuTypes.MenuItemSubTitleProps, import("@thestralui/web").ThestralUITextElement, Omit<import("@thestralui/web").TextNonStyleProps, keyof BaseMenuTypes.MenuItemSubTitleProps> & BaseMenuTypes.MenuItemSubTitleProps, import("@thestralui/web").TextStylePropsBase, Omit<{}, keyof BaseMenuTypes.MenuItemSubTitleProps>, {}>;
    ItemImage: import("@thestralui/web").RefComponent<ThestralUIElement, import("@thestralui/image").ImageProps>;
    ItemIcon: import("@thestralui/web").ThestralUIComponent<Omit<ViewProps, keyof import("@thestralui/web").StackNonStyleProps | keyof import("@thestralui/web").StackStyleBase> & import("@thestralui/web").StackNonStyleProps & import("@thestralui/web").WithThemeValues<Omit<import("@thestralui/web").StackStyleBase, never>> & import("@thestralui/web").WithFlatVariantValues<{}> & import("@thestralui/web").WithShorthands<import("@thestralui/web").WithThemeValues<import("@thestralui/web").StackStyleBase>>, ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, keyof import("@thestralui/web").StackNonStyleProps | keyof import("@thestralui/web").StackStyleBase> & import("@thestralui/web").StackNonStyleProps & import("@thestralui/web").WithThemeValues<Omit<import("@thestralui/web").StackStyleBase, never>> & import("@thestralui/web").WithFlatVariantValues<{}> & import("@thestralui/web").WithShorthands<import("@thestralui/web").WithThemeValues<import("@thestralui/web").StackStyleBase>>, import("@thestralui/web").StackStyleBase, Omit<{}, keyof import("@thestralui/web").StackNonStyleProps | keyof import("@thestralui/web").StackStyleBase>, {}>;
    ScrollView: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, import("@thestralui/scroll-view").ScrollViewRef, Omit<import("@thestralui/web").ThestralUIComponentPropsBaseBase, "children"> & Omit<import("@thestralui/web").StackNonStyleProps, "onScroll" | "style"> & import("@thestralui/web").RNViewProps & Omit<import("@thestralui/react-native-types").ScrollViewProps, "contentContainerStyle" | "keyboardShouldPersistTaps" | "onMomentumScrollBegin" | "onMomentumScrollEnd" | "onScrollBeginDrag" | "onScrollEndDrag" | "onScrollToTop" | "pointerEvents" | "refreshControl" | keyof import("@thestralui/web").RNViewProps | keyof import("@thestralui/web").StackNonStyleProps> & {
        pointerEvents?: import("@thestralui/web").ViewProps['pointerEvents'];
        style?: import("@thestralui/web").StackNonStyleProps['style'];
        contentContainerStyle?: import("@thestralui/web").StylePiece | import("@thestralui/web").StackNonStyleProps['style'];
        refreshControl?: React.ReactElement<{
            style?: import("@thestralui/web").StackNonStyleProps['style'];
        }>;
        keyboardShouldPersistTaps?: boolean | 'always' | 'never' | 'handled';
        onScroll?: import("@thestralui/scroll-view").WebScrollEventHandler;
        onScrollToTop?: import("@thestralui/scroll-view").WebScrollEventHandler;
        onScrollBeginDrag?: import("@thestralui/scroll-view").WebScrollEventHandler;
        onScrollEndDrag?: import("@thestralui/scroll-view").WebScrollEventHandler;
        onMomentumScrollBegin?: import("@thestralui/scroll-view").WebScrollEventHandler;
        onMomentumScrollEnd?: import("@thestralui/scroll-view").WebScrollEventHandler;
    } & React.RefAttributes<import("@thestralui/scroll-view").ScrollViewRef>, import("@thestralui/web").StackStyleBase, {}, {
        acceptsClassName: true;
        neverFlatten: true;
    } & import("@thestralui/web").StaticConfigPublic>;
}>;
export type { MenuArrowProps, MenuCheckboxItemProps, MenuContentProps, MenuGroupProps, MenuItemIndicatorProps, MenuItemProps, MenuLabelProps, MenuPortalProps, MenuProps, MenuRadioGroupProps, MenuRadioItemProps, MenuScrollViewProps, MenuSubContentProps, MenuSubProps, MenuSubTriggerProps, MenuTriggerProps, MenuTriggerGroupProps, };
//# sourceMappingURL=createNonNativeMenu.d.ts.map