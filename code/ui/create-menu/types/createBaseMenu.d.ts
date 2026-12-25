import { Dismissable as DismissableLayer } from '@thestralui/dismissable';
import { FocusScope } from '@thestralui/focus-scope';
import { type ImageProps } from '@thestralui/image';
import type { PopperContentProps } from '@thestralui/popper';
import * as PopperPrimitive from '@thestralui/popper';
import type { RovingFocusGroupProps } from '@thestralui/roving-focus';
import type { ThestralUIElement, TextProps } from '@thestralui/web';
import { type GetRef, type ViewProps, View } from '@thestralui/web';
import * as React from 'react';
type Direction = 'ltr' | 'rtl';
type ScopedProps<P> = P & {
    scope?: string;
};
interface MenuBaseProps extends PopperPrimitive.PopperProps {
    children?: React.ReactNode;
    open?: boolean;
    onOpenChange?(open: boolean): void;
    dir?: Direction;
    modal?: boolean;
    native?: boolean;
}
type PopperAnchorProps = React.ComponentPropsWithoutRef<typeof PopperPrimitive.PopperAnchor>;
interface MenuAnchorProps extends PopperAnchorProps {
}
interface MenuPortalProps {
    children?: React.ReactNode;
    /**
     * Used to force mounting when more control is needed. Useful when
     * controlling animation with React animation libraries.
     */
    forceMount?: boolean;
    zIndex?: number;
}
/**
 * We purposefully don't union MenuRootContent and MenuSubContent props here because
 * they have conflicting prop types. We agreed that we would allow MenuSubContent to
 * accept props that it would just ignore.
 */
interface MenuContentProps extends MenuRootContentTypeProps {
    /**
     * Used to force mounting when more control is needed. Useful when
     * controlling animation with React animation libraries.
     */
    forceMount?: boolean;
}
interface MenuRootContentTypeProps extends Omit<MenuContentImplProps, keyof MenuContentImplPrivateProps> {
}
type MenuContentImplElement = GetRef<typeof PopperPrimitive.PopperContent>;
type FocusScopeProps = React.ComponentPropsWithoutRef<typeof FocusScope>;
type DismissableLayerProps = React.ComponentPropsWithoutRef<typeof DismissableLayer>;
type MenuContentImplPrivateProps = {
    onOpenAutoFocus?: FocusScopeProps['onMountAutoFocus'];
    onDismiss?: DismissableLayerProps['onDismiss'];
    disableOutsidePointerEvents?: DismissableLayerProps['disableOutsidePointerEvents'];
    /**
     * Whether scrolling outside the `MenuContent` should be prevented
     * (default: `false`)
     */
    disableOutsideScroll?: boolean;
    /**
     * Whether focus should be trapped within the `MenuContent`
     * (default: false)
     */
    trapFocus?: FocusScopeProps['trapped'];
};
interface MenuContentImplProps extends MenuContentImplPrivateProps, Omit<PopperContentProps, 'dir' | 'onPlaced'> {
    /**
     * Whether to disable dismissing the menu when the user scrolls outside of it
     * (default: false, meaning scroll will dismiss on web)
     */
    disableDismissOnScroll?: boolean;
    /**
     * Event handler called when auto-focusing on close.
     * Can be canceled.
     */
    onCloseAutoFocus?: FocusScopeProps['onUnmountAutoFocus'];
    /**
     * Whether keyboard navigation should loop around
     * @defaultValue false
     */
    loop?: RovingFocusGroupProps['loop'];
    onEntryFocus?: RovingFocusGroupProps['onEntryFocus'];
    onEscapeKeyDown?: DismissableLayerProps['onEscapeKeyDown'];
    onPointerDownOutside?: DismissableLayerProps['onPointerDownOutside'];
    onFocusOutside?: DismissableLayerProps['onFocusOutside'];
    onInteractOutside?: DismissableLayerProps['onInteractOutside'];
}
interface MenuGroupProps extends ViewProps {
}
interface MenuLabelProps extends TextProps {
    textValue?: string;
}
interface MenuItemProps extends Omit<MenuItemImplProps, 'onSelect'> {
    onSelect?: (event: Event) => void;
    /**
     * Prevents the menu from closing when this item is selected.
     * Useful for toggle items or multi-select scenarios.
     */
    preventCloseOnSelect?: boolean;
}
interface MenuItemImplProps extends ViewProps {
    hidden?: boolean;
    destructive?: boolean;
    disabled?: boolean;
    textValue?: string;
}
interface MenuItemTitleProps extends TextProps {
}
interface MenuItemSubTitleProps extends TextProps {
}
type MenuItemIconProps = ViewProps;
type CheckedState = boolean | 'indeterminate';
interface MenuCheckboxItemProps extends MenuItemProps {
    checked?: CheckedState;
    onCheckedChange?: (checked: boolean) => void;
}
interface MenuRadioGroupProps extends MenuGroupProps {
    value?: string;
    onValueChange?: (value: string) => void;
}
interface MenuRadioItemProps extends MenuItemProps {
    hidden?: boolean;
    value: string;
}
type PrimitiveSpanProps = React.ComponentPropsWithoutRef<typeof View>;
interface MenuItemIndicatorProps extends PrimitiveSpanProps {
    /**
     * Used to force mounting when more control is needed. Useful when
     * controlling animation with React animation libraries.
     */
    forceMount?: boolean;
}
interface MenuSeparatorProps extends ViewProps {
}
type PopperArrowProps = React.ComponentPropsWithoutRef<typeof PopperPrimitive.PopperArrow>;
type MenuArrowProps = PopperArrowProps;
export interface MenuSubProps extends PopperPrimitive.PopperProps {
    children?: React.ReactNode;
    open?: boolean;
    onOpenChange?(open: boolean): void;
}
interface MenuSubTriggerProps extends Omit<MenuItemImplProps, 'onSelect'> {
    onSelect?: (event: Event) => void;
}
export type MenuSubContentElement = MenuContentImplElement;
export interface MenuSubContentProps extends Omit<MenuContentImplProps, keyof MenuContentImplPrivateProps | 'onCloseAutoFocus' | 'onEntryFocus' | 'side' | 'align'> {
    /**
     * Used to force mounting when more control is needed. Useful when
     * controlling animation with React animation libraries.
     */
    forceMount?: boolean;
}
export declare function createBaseMenu(): {
    Menu: import("@thestralui/web").Combined<{
        (props: ScopedProps<MenuBaseProps>): React.JSX.Element;
        displayName: string;
    }, {
        Anchor: {
            (props: MenuAnchorProps): React.JSX.Element;
            displayName: string;
        };
        Portal: {
            (props: ScopedProps<MenuPortalProps>): React.JSX.Element;
            displayName: string;
        };
        Content: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, keyof MenuContentProps> & MenuContentProps & {
            scope?: string;
        }, import("@thestralui/web").StackStyleBase, Omit<{}, keyof MenuContentProps>, import("@thestralui/web").StaticConfigPublic>;
        Group: import("@thestralui/web").ThestralUIComponent<Omit<ViewProps, keyof MenuGroupProps> & MenuGroupProps, ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, keyof MenuGroupProps> & MenuGroupProps, import("@thestralui/web").StackStyleBase, Omit<{}, keyof MenuGroupProps>, {}>;
        Label: import("@thestralui/web").ThestralUIComponent<Omit<TextProps, keyof MenuLabelProps> & MenuLabelProps, import("@thestralui/web").ThestralUITextElement, Omit<import("@thestralui/web").TextNonStyleProps, keyof MenuLabelProps> & MenuLabelProps, import("@thestralui/web").TextStylePropsBase, Omit<{}, keyof MenuLabelProps>, {}>;
        Item: import("@thestralui/web").ThestralUIComponent<Omit<ViewProps, "scope" | keyof MenuItemProps> & MenuItemProps & {
            scope?: string;
        }, ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, "scope" | keyof MenuItemProps> & MenuItemProps & {
            scope?: string;
        }, import("@thestralui/web").StackStyleBase, Omit<{}, "scope" | keyof MenuItemProps>, {}>;
        CheckboxItem: import("@thestralui/web").ThestralUIComponent<Omit<ViewProps, "scope" | keyof MenuCheckboxItemProps> & MenuCheckboxItemProps & {
            scope?: string;
        }, ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, "scope" | keyof MenuCheckboxItemProps> & MenuCheckboxItemProps & {
            scope?: string;
        }, import("@thestralui/web").StackStyleBase, Omit<{}, "scope" | keyof MenuCheckboxItemProps>, {}>;
        RadioGroup: import("@thestralui/web").ThestralUIComponent<Omit<ViewProps, "scope" | keyof MenuRadioGroupProps> & MenuRadioGroupProps & {
            scope?: string;
        }, ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, "scope" | keyof MenuRadioGroupProps> & MenuRadioGroupProps & {
            scope?: string;
        }, import("@thestralui/web").StackStyleBase, Omit<{}, "scope" | keyof MenuRadioGroupProps>, {}>;
        RadioItem: import("@thestralui/web").ThestralUIComponent<Omit<ViewProps, "scope" | keyof MenuRadioItemProps> & MenuRadioItemProps & {
            scope?: string;
        }, ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, "scope" | keyof MenuRadioItemProps> & MenuRadioItemProps & {
            scope?: string;
        }, import("@thestralui/web").StackStyleBase, Omit<{}, "scope" | keyof MenuRadioItemProps>, {}>;
        ItemIndicator: import("@thestralui/web").ThestralUIComponent<Omit<ViewProps, "scope" | keyof MenuItemIndicatorProps> & MenuItemIndicatorProps & {
            scope?: string;
        }, ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, "scope" | keyof MenuItemIndicatorProps> & MenuItemIndicatorProps & {
            scope?: string;
        }, import("@thestralui/web").StackStyleBase, Omit<{}, "scope" | keyof MenuItemIndicatorProps>, {}>;
        Separator: import("@thestralui/web").ThestralUIComponent<Omit<ViewProps, keyof MenuSeparatorProps> & MenuSeparatorProps, ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, keyof MenuSeparatorProps> & MenuSeparatorProps, import("@thestralui/web").StackStyleBase, Omit<{}, keyof MenuSeparatorProps>, {}>;
        Arrow: import("@thestralui/web").RefComponent<ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps & import("@thestralui/web").WithThemeValues<Omit<import("@thestralui/web").StackStyleBase, never>> & import("@thestralui/web").WithFlatVariantValues<{}> & import("@thestralui/web").WithShorthands<import("@thestralui/web").WithThemeValues<import("@thestralui/web").StackStyleBase>> & PopperPrimitive.PopperArrowExtraProps & import("@thestralui/web").RefProp<ThestralUIElement>, "ref">>;
        Sub: React.FC<ScopedProps<MenuSubProps>>;
        SubTrigger: import("@thestralui/web").RefComponent<ThestralUIElement, ScopedProps<MenuSubTriggerProps>>;
        SubContent: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, keyof MenuSubContentProps> & MenuSubContentProps & {
            scope?: string;
        }, import("@thestralui/web").StackStyleBase, Omit<{}, keyof MenuSubContentProps>, import("@thestralui/web").StaticConfigPublic>;
        ItemTitle: import("@thestralui/web").ThestralUIComponent<Omit<TextProps, keyof MenuItemTitleProps> & MenuItemTitleProps, import("@thestralui/web").ThestralUITextElement, Omit<import("@thestralui/web").TextNonStyleProps, keyof MenuItemTitleProps> & MenuItemTitleProps, import("@thestralui/web").TextStylePropsBase, Omit<{}, keyof MenuItemTitleProps>, {}>;
        ItemSubtitle: import("@thestralui/web").ThestralUIComponent<Omit<TextProps, keyof MenuItemSubTitleProps> & MenuItemSubTitleProps, import("@thestralui/web").ThestralUITextElement, Omit<import("@thestralui/web").TextNonStyleProps, keyof MenuItemSubTitleProps> & MenuItemSubTitleProps, import("@thestralui/web").TextStylePropsBase, Omit<{}, keyof MenuItemSubTitleProps>, {}>;
        ItemImage: import("@thestralui/web").RefComponent<ThestralUIElement, ImageProps>;
        ItemIcon: import("@thestralui/web").ThestralUIComponent<Omit<ViewProps, keyof import("@thestralui/web").StackNonStyleProps | keyof import("@thestralui/web").StackStyleBase> & import("@thestralui/web").StackNonStyleProps & import("@thestralui/web").WithThemeValues<Omit<import("@thestralui/web").StackStyleBase, never>> & import("@thestralui/web").WithFlatVariantValues<{}> & import("@thestralui/web").WithShorthands<import("@thestralui/web").WithThemeValues<import("@thestralui/web").StackStyleBase>>, ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, keyof import("@thestralui/web").StackNonStyleProps | keyof import("@thestralui/web").StackStyleBase> & import("@thestralui/web").StackNonStyleProps & import("@thestralui/web").WithThemeValues<Omit<import("@thestralui/web").StackStyleBase, never>> & import("@thestralui/web").WithFlatVariantValues<{}> & import("@thestralui/web").WithShorthands<import("@thestralui/web").WithThemeValues<import("@thestralui/web").StackStyleBase>>, import("@thestralui/web").StackStyleBase, Omit<{}, keyof import("@thestralui/web").StackNonStyleProps | keyof import("@thestralui/web").StackStyleBase>, {}>;
    }>;
};
export type { MenuAnchorProps, MenuArrowProps, MenuCheckboxItemProps, MenuContentProps, MenuGroupProps, MenuItemIconProps, MenuItemIndicatorProps, MenuItemProps, MenuItemSubTitleProps, MenuItemTitleProps, MenuLabelProps, MenuPortalProps, MenuBaseProps as MenuProps, MenuRadioGroupProps, MenuRadioItemProps, MenuSeparatorProps, MenuSubTriggerProps, };
//# sourceMappingURL=createBaseMenu.d.ts.map