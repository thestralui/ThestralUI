import type * as BaseMenuTypes from './create-menu.js';
import { type MenuArrowProps as BaseMenuArrowProps, type MenuCheckboxItemProps as BaseMenuCheckboxItemProps, type MenuContentProps as BaseMenuContentProps, type MenuGroupProps as BaseMenuGroupProps, type MenuItemIndicatorProps as BaseMenuItemIndicatorProps, type MenuItemProps as BaseMenuItemProps, type MenuLabelProps as BaseMenuLabelProps, type MenuPortalProps as BaseMenuPortalProps, type MenuRadioGroupProps as BaseMenuRadioGroupProps, type MenuRadioItemProps as BaseMenuRadioItemProps, type MenuSeparatorProps as BaseMenuSeparatorProps, type MenuSubContentProps as BaseMenuSubContentProps, type MenuSubTriggerProps as BaseMenuSubTriggerProps } from './create-menu.js';
import { type ScrollViewProps } from '../../layout/scroll-view/index.js';
import { type ThestralUIElement } from '../../../styling/types/types.js';
import { type ViewProps } from '../../../styling/View.js';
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
export declare function createNonNativeMenu(): import("../../../styling/withStaticProperties.js").Combined<{
    (props: ScopedProps<MenuProps>): React.JSX.Element;
    displayName: string;
}, {
    Root: {
        (props: ScopedProps<MenuProps>): React.JSX.Element;
        displayName: string;
    };
    Trigger: import("../../../styling/types/types.js").ThestralUIComponent<Omit<ViewProps, "scope" | keyof MenuTriggerProps> & MenuTriggerProps & {
        scope?: string;
    }, ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps, "scope" | keyof MenuTriggerProps> & MenuTriggerProps & {
        scope?: string;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope" | keyof MenuTriggerProps>, {}>;
    TriggerGroup: import("../../../styling/types/types.js").ThestralUIComponent<Omit<ViewProps, "dir" | keyof import("../../../styling/types/types.js").StackNonStyleProps | keyof import("../../../styling/types/types.js").StackStyleBase> & import("../../../styling/types/types.js").StackNonStyleProps & import("../../../styling/types/types.js").WithThemeValues<Omit<import("../../../styling/types/types.js").StackStyleBase, never>> & import("../../../styling/types/types.js").WithFlatVariantValues<{}> & import("../../../styling/types/types.js").WithShorthands<import("../../../styling/types/types.js").WithThemeValues<import("../../../styling/types/types.js").StackStyleBase>> & {
        dir?: Direction;
    }, ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps, "dir" | keyof import("../../../styling/types/types.js").StackNonStyleProps | keyof import("../../../styling/types/types.js").StackStyleBase> & import("../../../styling/types/types.js").StackNonStyleProps & import("../../../styling/types/types.js").WithThemeValues<Omit<import("../../../styling/types/types.js").StackStyleBase, never>> & import("../../../styling/types/types.js").WithFlatVariantValues<{}> & import("../../../styling/types/types.js").WithShorthands<import("../../../styling/types/types.js").WithThemeValues<import("../../../styling/types/types.js").StackStyleBase>> & {
        dir?: Direction;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "dir" | keyof import("../../../styling/types/types.js").StackNonStyleProps | keyof import("../../../styling/types/types.js").StackStyleBase>, {}>;
    Portal: {
        (props: ScopedProps<MenuPortalProps>): React.JSX.Element;
        displayName: string;
    };
    Content: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, keyof BaseMenuContentProps> & BaseMenuContentProps & {
        scope?: string;
    }, keyof MenuContentProps> & MenuContentProps & {
        scope?: string;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<Omit<{}, keyof BaseMenuContentProps>, keyof MenuContentProps>, import("../../../styling/types/types.js").StaticConfigPublic>;
    Group: import("../../../styling/types/types.js").ThestralUIComponent<Omit<ViewProps, keyof BaseMenuGroupProps> & BaseMenuGroupProps, ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps, keyof BaseMenuGroupProps> & BaseMenuGroupProps, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, keyof BaseMenuGroupProps>, {}>;
    Label: import("../../../styling/types/types.js").ThestralUIComponent<Omit<import("../../../styling/types/types.js").TextProps, keyof BaseMenuLabelProps> & BaseMenuLabelProps, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps, keyof BaseMenuLabelProps> & BaseMenuLabelProps, import("../../../styling/types/types.js").TextStylePropsBase, Omit<{}, keyof BaseMenuLabelProps>, {}>;
    Item: import("../../../styling/types/types.js").ThestralUIComponent<Omit<ViewProps, "scope" | keyof BaseMenuItemProps> & BaseMenuItemProps & {
        scope?: string;
    }, ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps, "scope" | keyof BaseMenuItemProps> & BaseMenuItemProps & {
        scope?: string;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope" | keyof BaseMenuItemProps>, {}>;
    CheckboxItem: import("../../../styling/types/types.js").ThestralUIComponent<Omit<ViewProps, "scope" | keyof BaseMenuCheckboxItemProps> & BaseMenuCheckboxItemProps & {
        scope?: string;
    }, ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps, "scope" | keyof BaseMenuCheckboxItemProps> & BaseMenuCheckboxItemProps & {
        scope?: string;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope" | keyof BaseMenuCheckboxItemProps>, {}>;
    RadioGroup: import("../../../styling/types/types.js").ThestralUIComponent<Omit<ViewProps, "scope" | keyof BaseMenuRadioGroupProps> & BaseMenuRadioGroupProps & {
        scope?: string;
    }, ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps, "scope" | keyof BaseMenuRadioGroupProps> & BaseMenuRadioGroupProps & {
        scope?: string;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope" | keyof BaseMenuRadioGroupProps>, {}>;
    RadioItem: import("../../../styling/types/types.js").ThestralUIComponent<Omit<ViewProps, "scope" | keyof BaseMenuRadioItemProps> & BaseMenuRadioItemProps & {
        scope?: string;
    }, ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps, "scope" | keyof BaseMenuRadioItemProps> & BaseMenuRadioItemProps & {
        scope?: string;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope" | keyof BaseMenuRadioItemProps>, {}>;
    ItemIndicator: import("../../../styling/types/types.js").ThestralUIComponent<Omit<ViewProps, "scope" | keyof BaseMenuItemIndicatorProps> & BaseMenuItemIndicatorProps & {
        scope?: string;
    }, ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps, "scope" | keyof BaseMenuItemIndicatorProps> & BaseMenuItemIndicatorProps & {
        scope?: string;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope" | keyof BaseMenuItemIndicatorProps>, {}>;
    Separator: import("../../../styling/types/types.js").ThestralUIComponent<Omit<ViewProps, keyof BaseMenuSeparatorProps> & BaseMenuSeparatorProps, ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps, keyof BaseMenuSeparatorProps> & BaseMenuSeparatorProps, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, keyof BaseMenuSeparatorProps>, {}>;
    Arrow: import("../../../runtime/refs/index.js").RefComponent<ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps & import("../../../styling/types/types.js").WithThemeValues<Omit<import("../../../styling/types/types.js").StackStyleBase, never>> & import("../../../styling/types/types.js").WithFlatVariantValues<{}> & import("../../../styling/types/types.js").WithShorthands<import("../../../styling/types/types.js").WithThemeValues<import("../../../styling/types/types.js").StackStyleBase>> & import("../../../behaviors/positioning/Popper.js").PopperArrowExtraProps & import("../../../runtime/refs/index.js").RefProp<ThestralUIElement>, "ref">>;
    Sub: {
        (props: ScopedProps<MenuSubProps>): React.JSX.Element;
        displayName: string;
    };
    SubTrigger: import("../../../runtime/refs/index.js").RefComponent<ThestralUIElement, BaseMenuSubTriggerProps & {
        scope?: string;
    }>;
    SubContent: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, keyof BaseMenuSubContentProps> & BaseMenuSubContentProps & {
        scope?: string;
    }, keyof BaseMenuSubContentProps> & BaseMenuSubContentProps & {
        scope?: string;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<Omit<{}, keyof BaseMenuSubContentProps>, keyof BaseMenuSubContentProps>, import("../../../styling/types/types.js").StaticConfigPublic>;
    ItemTitle: import("../../../styling/types/types.js").ThestralUIComponent<Omit<import("../../../styling/types/types.js").TextProps, keyof BaseMenuTypes.MenuItemTitleProps> & BaseMenuTypes.MenuItemTitleProps, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps, keyof BaseMenuTypes.MenuItemTitleProps> & BaseMenuTypes.MenuItemTitleProps, import("../../../styling/types/types.js").TextStylePropsBase, Omit<{}, keyof BaseMenuTypes.MenuItemTitleProps>, {}>;
    ItemSubtitle: import("../../../styling/types/types.js").ThestralUIComponent<Omit<import("../../../styling/types/types.js").TextProps, keyof BaseMenuTypes.MenuItemSubTitleProps> & BaseMenuTypes.MenuItemSubTitleProps, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps, keyof BaseMenuTypes.MenuItemSubTitleProps> & BaseMenuTypes.MenuItemSubTitleProps, import("../../../styling/types/types.js").TextStylePropsBase, Omit<{}, keyof BaseMenuTypes.MenuItemSubTitleProps>, {}>;
    ItemImage: import("../../../runtime/refs/index.js").RefComponent<ThestralUIElement, import("../../media/image/index.js").ImageProps>;
    ItemIcon: import("../../../styling/types/types.js").ThestralUIComponent<Omit<ViewProps, keyof import("../../../styling/types/types.js").StackNonStyleProps | keyof import("../../../styling/types/types.js").StackStyleBase> & import("../../../styling/types/types.js").StackNonStyleProps & import("../../../styling/types/types.js").WithThemeValues<Omit<import("../../../styling/types/types.js").StackStyleBase, never>> & import("../../../styling/types/types.js").WithFlatVariantValues<{}> & import("../../../styling/types/types.js").WithShorthands<import("../../../styling/types/types.js").WithThemeValues<import("../../../styling/types/types.js").StackStyleBase>>, ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps, keyof import("../../../styling/types/types.js").StackNonStyleProps | keyof import("../../../styling/types/types.js").StackStyleBase> & import("../../../styling/types/types.js").StackNonStyleProps & import("../../../styling/types/types.js").WithThemeValues<Omit<import("../../../styling/types/types.js").StackStyleBase, never>> & import("../../../styling/types/types.js").WithFlatVariantValues<{}> & import("../../../styling/types/types.js").WithShorthands<import("../../../styling/types/types.js").WithThemeValues<import("../../../styling/types/types.js").StackStyleBase>>, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, keyof import("../../../styling/types/types.js").StackNonStyleProps | keyof import("../../../styling/types/types.js").StackStyleBase>, {}>;
    ScrollView: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../layout/scroll-view/index.js").ScrollViewRef, Omit<import("../../../styling/types/types.js").ThestralUIComponentPropsBaseBase, "children"> & Omit<import("../../../styling/types/types.js").StackNonStyleProps, "onScroll" | "style"> & import("../../../styling/types/RNExclusiveTypes.js").RNViewProps & Omit<import("../../../styling/types/native/index.js").ScrollViewProps, "contentContainerStyle" | "keyboardShouldPersistTaps" | "onMomentumScrollBegin" | "onMomentumScrollEnd" | "onScrollBeginDrag" | "onScrollEndDrag" | "onScrollToTop" | "pointerEvents" | "refreshControl" | keyof import("../../../styling/types/RNExclusiveTypes.js").RNViewProps | keyof import("../../../styling/types/types.js").StackNonStyleProps> & {
        pointerEvents?: ViewProps['pointerEvents'];
        style?: import("../../../styling/types/types.js").StackNonStyleProps['style'];
        contentContainerStyle?: import("../../../styling/types/types.js").StylePiece | import("../../../styling/types/types.js").StackNonStyleProps['style'];
        refreshControl?: React.ReactElement<{
            style?: import("../../../styling/types/types.js").StackNonStyleProps['style'];
        }>;
        keyboardShouldPersistTaps?: boolean | 'always' | 'never' | 'handled';
        onScroll?: import("../../layout/scroll-view/index.js").WebScrollEventHandler;
        onScrollToTop?: import("../../layout/scroll-view/index.js").WebScrollEventHandler;
        onScrollBeginDrag?: import("../../layout/scroll-view/index.js").WebScrollEventHandler;
        onScrollEndDrag?: import("../../layout/scroll-view/index.js").WebScrollEventHandler;
        onMomentumScrollBegin?: import("../../layout/scroll-view/index.js").WebScrollEventHandler;
        onMomentumScrollEnd?: import("../../layout/scroll-view/index.js").WebScrollEventHandler;
    } & React.RefAttributes<import("../../layout/scroll-view/index.js").ScrollViewRef>, import("../../../styling/types/types.js").StackStyleBase, {}, {
        acceptsClassName: true;
        neverFlatten: true;
    } & import("../../../styling/types/types.js").StaticConfigPublic>;
}>;
export type { MenuArrowProps, MenuCheckboxItemProps, MenuContentProps, MenuGroupProps, MenuItemIndicatorProps, MenuItemProps, MenuLabelProps, MenuPortalProps, MenuProps, MenuRadioGroupProps, MenuRadioItemProps, MenuScrollViewProps, MenuSubContentProps, MenuSubProps, MenuSubTriggerProps, MenuTriggerProps, MenuTriggerGroupProps, };
//# sourceMappingURL=create-non-native-menu.d.ts.map