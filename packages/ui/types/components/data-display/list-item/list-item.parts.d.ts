import type { TextParentStyles } from '../../typography/text/index.js';
import { textParentProps } from '../../typography/text/index.js';
import type { ColorTokens, GetProps } from '../../../styling/types/types.js';
import type { NativeValue } from '@thestralui/core/controls/platform';
import type { SystemListItem } from '../../../styling/systemComponents.js';
import { View } from '../../../styling/View.js';
import type { ElementType, FunctionComponent, JSX, ReactNode } from 'react';
export declare const ListItemAccessoryContext: import("react").Context<boolean>;
type IconProp = JSX.Element | FunctionComponent<{
    color?: any;
    size?: any;
}> | null;
/**
 * The three props every part shares. A styled component that declares this
 * context reads these from an ancestor and, for any it was passed directly,
 * republishes them to its own descendants — which is the whole mechanism for
 * getting size and color from a ListItem down to its text and icons.
 */
export declare const ListItemContext: import("../../../styling/types/types.js").StyledContext<{
    size?: string | boolean;
    variant?: 'outlined';
    color?: ColorTokens | string;
}, "color" | "size" | "variant">;
export declare const ListItemFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/types.js").StackNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
    disabled?: boolean | undefined;
    size?: string | boolean | undefined;
    variant?: "outlined" | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const ListItemText: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, import("../../../styling/types/types.js").TextNonStyleProps, import("../../../styling/types/types.js").TextStylePropsBase, {
    size?: import("../../../styling/typography/get-font-sized.js").GetFontSizedInput | undefined;
    variant?: "outlined" | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const ListItemSubtitle: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, import("../../../styling/types/types.js").TextNonStyleProps, import("../../../styling/types/types.js").TextStylePropsBase, {
    size?: import("../../../styling/typography/get-font-sized.js").GetFontSizedInput | undefined;
    variant?: "outlined" | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const ListItemTitle: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, import("../../../styling/types/types.js").TextNonStyleProps, import("../../../styling/types/types.js").TextStylePropsBase, {
    size?: import("../../../styling/typography/get-font-sized.js").GetFontSizedInput | undefined;
    variant?: "outlined" | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export type ListItemIconProps = {
    children: ReactNode;
    size?: string | number | boolean;
    scaleIcon?: number;
};
/**
 * The props `useListItem` reads and replaces, so exactly what its result omits.
 */
type ListItemConsumedProps = {
    dir?: 'ltr' | 'rtl';
    native?: NativeValue<'mobile' | 'ios' | 'android'>;
    /** A platform symbol name in the leading image slot. */
    systemImage?: string;
    accessory?: 'disclosure' | 'checkmark' | 'detail' | 'none';
    separator?: boolean;
    checked?: boolean;
    children?: ReactNode;
    icon?: IconProp;
    iconAfter?: IconProp;
    iconSize?: string | number | boolean;
    scaleIcon?: number;
    subTitle?: ReactNode;
    title?: ReactNode;
};
export type ListItemBehaviorProps = TextParentStyles & ListItemConsumedProps & {
    onLayout?: React.ComponentProps<typeof SystemListItem>['onLayout'];
    color?: ColorTokens | string;
    size?: string | boolean;
};
/**
 * What `useListItem` returns: the caller's props minus the ones it consumed.
 * Spelled out rather than cast, so a skin that spreads the result onto a frame
 * is type-checked on exactly what it will receive.
 */
export type UseListItemProps<Props extends ListItemBehaviorProps> = Omit<Omit<Props, keyof TextParentStyles | keyof typeof textParentProps>, keyof ListItemConsumedProps> & Partial<Pick<ListItemFrameProps, 'role' | 'tabIndex' | 'onKeyDown' | 'aria-checked' | 'aria-labelledby' | 'id' | 'accessibilityState'>> & {
    children: ReactNode;
    color?: Props['color'];
};
export declare function useListItem<Props extends ListItemBehaviorProps>(propsIn: Props, { Title, Subtitle, Text, }?: {
    Title?: ElementType;
    Subtitle?: ElementType;
    Text?: ElementType;
}): {
    props: UseListItemProps<Props>;
    nativeProps?: React.ComponentProps<typeof SystemListItem> & {
        frame: GetProps<typeof View>;
    };
};
export type ListItemFrameProps = GetProps<typeof ListItemFrame>;
export {};
//# sourceMappingURL=list-item.parts.d.ts.map