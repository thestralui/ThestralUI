import { Dismissable as DismissableLayer } from '../../../behaviors/layering/Dismissable.js';
import { FocusScope } from '../../../behaviors/focus/scope/FocusScope.js';
import { type ImageProps } from '../../media/image/index.js';
import type { PopperContentProps } from '../../../behaviors/positioning/Popper.js';
import * as PopperPrimitive from '../../../behaviors/positioning/Popper.js';
import type { RovingFocusGroupProps } from '../../../behaviors/focus/RovingFocusGroup.js';
import type { ThestralUIElement, TextProps } from '../../../styling/types/types.js';
import { type GetRef } from '../../../styling/types/GetRef.js';
import { type ViewProps, View } from '../../../styling/View.js';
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
    native?: import('@thestralui/core/controls/platform').NativeValue<'mobile' | 'ios' | 'android'>;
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
interface MenuSubTriggerProps extends MenuItemImplProps {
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
    Menu: import("../../../styling/withStaticProperties.js").Combined<{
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
        Content: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, keyof MenuContentProps> & MenuContentProps & {
            scope?: string;
        }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, keyof MenuContentProps>, import("../../../styling/types/types.js").StaticConfigPublic>;
        Group: import("../../../styling/types/types.js").ThestralUIComponent<Omit<ViewProps, keyof MenuGroupProps> & MenuGroupProps, ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps, keyof MenuGroupProps> & MenuGroupProps, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, keyof MenuGroupProps>, {}>;
        Label: import("../../../styling/types/types.js").ThestralUIComponent<Omit<TextProps, keyof MenuLabelProps> & MenuLabelProps, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps, keyof MenuLabelProps> & MenuLabelProps, import("../../../styling/types/types.js").TextStylePropsBase, Omit<{}, keyof MenuLabelProps>, {}>;
        Item: import("../../../styling/types/types.js").ThestralUIComponent<Omit<ViewProps, "scope" | keyof MenuItemProps> & MenuItemProps & {
            scope?: string;
        }, ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps, "scope" | keyof MenuItemProps> & MenuItemProps & {
            scope?: string;
        }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope" | keyof MenuItemProps>, {}>;
        CheckboxItem: import("../../../styling/types/types.js").ThestralUIComponent<Omit<ViewProps, "scope" | keyof MenuCheckboxItemProps> & MenuCheckboxItemProps & {
            scope?: string;
        }, ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps, "scope" | keyof MenuCheckboxItemProps> & MenuCheckboxItemProps & {
            scope?: string;
        }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope" | keyof MenuCheckboxItemProps>, {}>;
        RadioGroup: import("../../../styling/types/types.js").ThestralUIComponent<Omit<ViewProps, "scope" | keyof MenuRadioGroupProps> & MenuRadioGroupProps & {
            scope?: string;
        }, ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps, "scope" | keyof MenuRadioGroupProps> & MenuRadioGroupProps & {
            scope?: string;
        }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope" | keyof MenuRadioGroupProps>, {}>;
        RadioItem: import("../../../styling/types/types.js").ThestralUIComponent<Omit<ViewProps, "scope" | keyof MenuRadioItemProps> & MenuRadioItemProps & {
            scope?: string;
        }, ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps, "scope" | keyof MenuRadioItemProps> & MenuRadioItemProps & {
            scope?: string;
        }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope" | keyof MenuRadioItemProps>, {}>;
        ItemIndicator: import("../../../styling/types/types.js").ThestralUIComponent<Omit<ViewProps, "scope" | keyof MenuItemIndicatorProps> & MenuItemIndicatorProps & {
            scope?: string;
        }, ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps, "scope" | keyof MenuItemIndicatorProps> & MenuItemIndicatorProps & {
            scope?: string;
        }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope" | keyof MenuItemIndicatorProps>, {}>;
        Separator: import("../../../styling/types/types.js").ThestralUIComponent<Omit<ViewProps, keyof MenuSeparatorProps> & MenuSeparatorProps, ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps, keyof MenuSeparatorProps> & MenuSeparatorProps, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, keyof MenuSeparatorProps>, {}>;
        Arrow: import("../../../runtime/refs/index.js").RefComponent<ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps & import("../../../styling/types/types.js").WithThemeValues<Omit<import("../../../styling/types/types.js").StackStyleBase, never>> & import("../../../styling/types/types.js").WithFlatVariantValues<{}> & import("../../../styling/types/types.js").WithShorthands<import("../../../styling/types/types.js").WithThemeValues<import("../../../styling/types/types.js").StackStyleBase>> & PopperPrimitive.PopperArrowExtraProps & import("../../../runtime/refs/index.js").RefProp<ThestralUIElement>, "ref">>;
        Sub: React.FC<ScopedProps<MenuSubProps>>;
        SubTrigger: import("../../../runtime/refs/index.js").RefComponent<ThestralUIElement, ScopedProps<MenuSubTriggerProps>>;
        SubContent: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, keyof MenuSubContentProps> & MenuSubContentProps & {
            scope?: string;
        }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, keyof MenuSubContentProps>, import("../../../styling/types/types.js").StaticConfigPublic>;
        ItemTitle: import("../../../styling/types/types.js").ThestralUIComponent<Omit<TextProps, keyof MenuItemTitleProps> & MenuItemTitleProps, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps, keyof MenuItemTitleProps> & MenuItemTitleProps, import("../../../styling/types/types.js").TextStylePropsBase, Omit<{}, keyof MenuItemTitleProps>, {}>;
        ItemSubtitle: import("../../../styling/types/types.js").ThestralUIComponent<Omit<TextProps, keyof MenuItemSubTitleProps> & MenuItemSubTitleProps, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps, keyof MenuItemSubTitleProps> & MenuItemSubTitleProps, import("../../../styling/types/types.js").TextStylePropsBase, Omit<{}, keyof MenuItemSubTitleProps>, {}>;
        ItemImage: import("../../../runtime/refs/index.js").RefComponent<ThestralUIElement, ImageProps>;
        ItemIcon: import("../../../styling/types/types.js").ThestralUIComponent<Omit<ViewProps, keyof import("../../../styling/types/types.js").StackNonStyleProps | keyof import("../../../styling/types/types.js").StackStyleBase> & import("../../../styling/types/types.js").StackNonStyleProps & import("../../../styling/types/types.js").WithThemeValues<Omit<import("../../../styling/types/types.js").StackStyleBase, never>> & import("../../../styling/types/types.js").WithFlatVariantValues<{}> & import("../../../styling/types/types.js").WithShorthands<import("../../../styling/types/types.js").WithThemeValues<import("../../../styling/types/types.js").StackStyleBase>>, ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps, keyof import("../../../styling/types/types.js").StackNonStyleProps | keyof import("../../../styling/types/types.js").StackStyleBase> & import("../../../styling/types/types.js").StackNonStyleProps & import("../../../styling/types/types.js").WithThemeValues<Omit<import("../../../styling/types/types.js").StackStyleBase, never>> & import("../../../styling/types/types.js").WithFlatVariantValues<{}> & import("../../../styling/types/types.js").WithShorthands<import("../../../styling/types/types.js").WithThemeValues<import("../../../styling/types/types.js").StackStyleBase>>, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, keyof import("../../../styling/types/types.js").StackNonStyleProps | keyof import("../../../styling/types/types.js").StackStyleBase>, {}>;
    }>;
};
export type { MenuAnchorProps, MenuArrowProps, MenuCheckboxItemProps, MenuContentProps, MenuGroupProps, MenuItemIconProps, MenuItemIndicatorProps, MenuItemProps, MenuItemSubTitleProps, MenuItemTitleProps, MenuLabelProps, MenuPortalProps, MenuBaseProps as MenuProps, MenuRadioGroupProps, MenuRadioItemProps, MenuSeparatorProps, MenuSubTriggerProps, };
//# sourceMappingURL=create-base-menu.d.ts.map