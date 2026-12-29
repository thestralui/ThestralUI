import { type ComponentSize, type GetProps } from '../../../styling/types/types.js';
import { SystemListItem } from '../../../styling/systemComponents.js';
import { type ListItemIconProps as ListItemBehaviorIconProps } from './index.js';
export type ListItemSize = ComponentSize | boolean;
export declare const ListItemFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/types.js").StackNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
    active?: boolean | undefined;
    disabled?: boolean | undefined;
    size?: string | boolean | undefined;
    variant?: "outlined" | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const ListItemText: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, import("../../../styling/types/types.js").TextNonStyleProps, import("../../../styling/types/types.js").TextStylePropsBase, {
    size?: string | number | boolean | undefined;
    variant?: "outlined" | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const ListItemTitle: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, import("../../../styling/types/types.js").TextNonStyleProps, import("../../../styling/types/types.js").TextStylePropsBase, {
    size?: string | number | boolean | undefined;
    variant?: "outlined" | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const ListItemSubtitle: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, import("../../../styling/types/types.js").TextNonStyleProps, import("../../../styling/types/types.js").TextStylePropsBase, {
    size?: string | number | boolean | undefined;
    variant?: "outlined" | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const ListItemIcon: ({ children, size, scaleIcon, }: ListItemBehaviorIconProps) => import("react").JSX.Element;
declare const ListItemComponent: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps, "maxFontSizeMultiplier" | "noTextWrap" | "onLayout" | "size" | "textProps" | ("color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection") | keyof {
    dir?: 'ltr' | 'rtl';
    native?: import("@thestralui/core/controls/platform").NativeValue<'mobile' | 'ios' | 'android'>;
    systemImage?: string;
    accessory?: 'disclosure' | 'checkmark' | 'detail' | 'none';
    separator?: boolean;
    checked?: boolean;
    children?: import("react").ReactNode;
    icon?: import("react").JSX.Element | import("react").FunctionComponent<{
        color?: any;
        size?: any;
    }> | null;
    iconAfter?: import("react").JSX.Element | import("react").FunctionComponent<{
        color?: any;
        size?: any;
    }> | null;
    iconSize?: string | number | boolean;
    scaleIcon?: number;
    subTitle?: import("react").ReactNode;
    title?: import("react").ReactNode;
}> & Partial<Pick<import("../../../styling/types/types.js").TextStyle, "color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection">> & Pick<import("../../../styling/types/types.js").WithShorthands<Partial<Pick<import("../../../styling/types/types.js").TextStyle, "color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection">>>, never> & {
    maxFontSizeMultiplier?: number;
    textProps?: Partial<import("../../typography/text/index.js").SizableTextProps>;
    noTextWrap?: boolean;
} & {
    dir?: 'ltr' | 'rtl';
    native?: import("@thestralui/core/controls/platform").NativeValue<'mobile' | 'ios' | 'android'>;
    systemImage?: string;
    accessory?: 'disclosure' | 'checkmark' | 'detail' | 'none';
    separator?: boolean;
    checked?: boolean;
    children?: import("react").ReactNode;
    icon?: import("react").JSX.Element | import("react").FunctionComponent<{
        color?: any;
        size?: any;
    }> | null;
    iconAfter?: import("react").JSX.Element | import("react").FunctionComponent<{
        color?: any;
        size?: any;
    }> | null;
    iconSize?: string | number | boolean;
    scaleIcon?: number;
    subTitle?: import("react").ReactNode;
    title?: import("react").ReactNode;
} & {
    onLayout?: React.ComponentProps<typeof SystemListItem>['onLayout'];
    color?: import("../../../styling/types/types.js").ColorTokens | string;
    size?: string | boolean;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{
    active?: boolean | undefined;
    disabled?: boolean | undefined;
    size?: string | boolean | undefined;
    variant?: "outlined" | undefined;
}, "maxFontSizeMultiplier" | "noTextWrap" | "onLayout" | "size" | "textProps" | ("color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection") | keyof {
    dir?: 'ltr' | 'rtl';
    native?: import("@thestralui/core/controls/platform").NativeValue<'mobile' | 'ios' | 'android'>;
    systemImage?: string;
    accessory?: 'disclosure' | 'checkmark' | 'detail' | 'none';
    separator?: boolean;
    checked?: boolean;
    children?: import("react").ReactNode;
    icon?: import("react").JSX.Element | import("react").FunctionComponent<{
        color?: any;
        size?: any;
    }> | null;
    iconAfter?: import("react").JSX.Element | import("react").FunctionComponent<{
        color?: any;
        size?: any;
    }> | null;
    iconSize?: string | number | boolean;
    scaleIcon?: number;
    subTitle?: import("react").ReactNode;
    title?: import("react").ReactNode;
}>, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const ListItem: import("../../../styling/withStaticProperties.js").Combined<import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps, "maxFontSizeMultiplier" | "noTextWrap" | "onLayout" | "size" | "textProps" | ("color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection") | keyof {
    dir?: 'ltr' | 'rtl';
    native?: import("@thestralui/core/controls/platform").NativeValue<'mobile' | 'ios' | 'android'>;
    systemImage?: string;
    accessory?: 'disclosure' | 'checkmark' | 'detail' | 'none';
    separator?: boolean;
    checked?: boolean;
    children?: import("react").ReactNode;
    icon?: import("react").JSX.Element | import("react").FunctionComponent<{
        color?: any;
        size?: any;
    }> | null;
    iconAfter?: import("react").JSX.Element | import("react").FunctionComponent<{
        color?: any;
        size?: any;
    }> | null;
    iconSize?: string | number | boolean;
    scaleIcon?: number;
    subTitle?: import("react").ReactNode;
    title?: import("react").ReactNode;
}> & Partial<Pick<import("../../../styling/types/types.js").TextStyle, "color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection">> & Pick<import("../../../styling/types/types.js").WithShorthands<Partial<Pick<import("../../../styling/types/types.js").TextStyle, "color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection">>>, never> & {
    maxFontSizeMultiplier?: number;
    textProps?: Partial<import("../../typography/text/index.js").SizableTextProps>;
    noTextWrap?: boolean;
} & {
    dir?: 'ltr' | 'rtl';
    native?: import("@thestralui/core/controls/platform").NativeValue<'mobile' | 'ios' | 'android'>;
    systemImage?: string;
    accessory?: 'disclosure' | 'checkmark' | 'detail' | 'none';
    separator?: boolean;
    checked?: boolean;
    children?: import("react").ReactNode;
    icon?: import("react").JSX.Element | import("react").FunctionComponent<{
        color?: any;
        size?: any;
    }> | null;
    iconAfter?: import("react").JSX.Element | import("react").FunctionComponent<{
        color?: any;
        size?: any;
    }> | null;
    iconSize?: string | number | boolean;
    scaleIcon?: number;
    subTitle?: import("react").ReactNode;
    title?: import("react").ReactNode;
} & {
    onLayout?: React.ComponentProps<typeof SystemListItem>['onLayout'];
    color?: import("../../../styling/types/types.js").ColorTokens | string;
    size?: string | boolean;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{
    active?: boolean | undefined;
    disabled?: boolean | undefined;
    size?: string | boolean | undefined;
    variant?: "outlined" | undefined;
}, "maxFontSizeMultiplier" | "noTextWrap" | "onLayout" | "size" | "textProps" | ("color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection") | keyof {
    dir?: 'ltr' | 'rtl';
    native?: import("@thestralui/core/controls/platform").NativeValue<'mobile' | 'ios' | 'android'>;
    systemImage?: string;
    accessory?: 'disclosure' | 'checkmark' | 'detail' | 'none';
    separator?: boolean;
    checked?: boolean;
    children?: import("react").ReactNode;
    icon?: import("react").JSX.Element | import("react").FunctionComponent<{
        color?: any;
        size?: any;
    }> | null;
    iconAfter?: import("react").JSX.Element | import("react").FunctionComponent<{
        color?: any;
        size?: any;
    }> | null;
    iconSize?: string | number | boolean;
    scaleIcon?: number;
    subTitle?: import("react").ReactNode;
    title?: import("react").ReactNode;
}>, import("../../../styling/types/types.js").StaticConfigPublic>, {
    Apply: import("react").Provider<{
        size?: string | boolean;
        variant?: 'outlined';
        color?: import("../../../styling/types/types.js").ColorTokens | string;
    }> & import("react").ProviderExoticComponent<Partial<{
        size?: string | boolean;
        variant?: 'outlined';
        color?: import("../../../styling/types/types.js").ColorTokens | string;
    }> & {
        children?: import("react").ReactNode;
        scope?: string;
    }>;
    Frame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/types.js").StackNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
        active?: boolean | undefined;
        disabled?: boolean | undefined;
        size?: string | boolean | undefined;
        variant?: "outlined" | undefined;
    }, import("../../../styling/types/types.js").StaticConfigPublic>;
    Icon: typeof ListItemIcon;
    Subtitle: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, import("../../../styling/types/types.js").TextNonStyleProps, import("../../../styling/types/types.js").TextStylePropsBase, {
        size?: string | number | boolean | undefined;
        variant?: "outlined" | undefined;
    }, import("../../../styling/types/types.js").StaticConfigPublic>;
    Text: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, import("../../../styling/types/types.js").TextNonStyleProps, import("../../../styling/types/types.js").TextStylePropsBase, {
        size?: string | number | boolean | undefined;
        variant?: "outlined" | undefined;
    }, import("../../../styling/types/types.js").StaticConfigPublic>;
    Title: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, import("../../../styling/types/types.js").TextNonStyleProps, import("../../../styling/types/types.js").TextStylePropsBase, {
        size?: string | number | boolean | undefined;
        variant?: "outlined" | undefined;
    }, import("../../../styling/types/types.js").StaticConfigPublic>;
}>;
export type ListItemProps = GetProps<typeof ListItemComponent>;
export {};
//# sourceMappingURL=list-item.skin.d.ts.map