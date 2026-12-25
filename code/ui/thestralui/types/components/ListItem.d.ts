import { type ComponentSize, type GetProps, SystemListItem } from '@thestralui/core';
import { type ListItemIconProps as ListItemBehaviorIconProps } from '@thestralui/list-item';
export type ListItemSize = ComponentSize | boolean;
export declare const ListItemFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").StackNonStyleProps, import("@thestralui/core").StackStyleBase, {
    active?: boolean | undefined;
    disabled?: boolean | undefined;
    size?: string | boolean | undefined;
    variant?: "outlined" | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export declare const ListItemText: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, import("@thestralui/core").TextNonStyleProps, import("@thestralui/core").TextStylePropsBase, {
    size?: string | number | boolean | undefined;
    variant?: "outlined" | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export declare const ListItemTitle: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, import("@thestralui/core").TextNonStyleProps, import("@thestralui/core").TextStylePropsBase, {
    size?: string | number | boolean | undefined;
    variant?: "outlined" | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export declare const ListItemSubtitle: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, import("@thestralui/core").TextNonStyleProps, import("@thestralui/core").TextStylePropsBase, {
    size?: string | number | boolean | undefined;
    variant?: "outlined" | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export declare const ListItemIcon: ({ children, size, scaleIcon, }: ListItemBehaviorIconProps) => import("react").JSX.Element;
declare const ListItemComponent: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").StackNonStyleProps, "maxFontSizeMultiplier" | "noTextWrap" | "onLayout" | "size" | "textProps" | ("color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection") | keyof {
    dir?: 'ltr' | 'rtl';
    native?: import("@thestralui/core").NativeValue<'mobile' | 'ios' | 'android'>;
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
}> & Partial<Pick<import("@thestralui/core").TextStyle, "color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection">> & Pick<import("@thestralui/core").WithShorthands<Partial<Pick<import("@thestralui/core").TextStyle, "color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection">>>, never> & {
    maxFontSizeMultiplier?: number;
    textProps?: Partial<import("@thestralui/text").SizableTextProps>;
    noTextWrap?: boolean;
} & {
    dir?: 'ltr' | 'rtl';
    native?: import("@thestralui/core").NativeValue<'mobile' | 'ios' | 'android'>;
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
    color?: import("@thestralui/core").ColorTokens | string;
    size?: string | boolean;
}, import("@thestralui/core").StackStyleBase, Omit<{
    active?: boolean | undefined;
    disabled?: boolean | undefined;
    size?: string | boolean | undefined;
    variant?: "outlined" | undefined;
}, "maxFontSizeMultiplier" | "noTextWrap" | "onLayout" | "size" | "textProps" | ("color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection") | keyof {
    dir?: 'ltr' | 'rtl';
    native?: import("@thestralui/core").NativeValue<'mobile' | 'ios' | 'android'>;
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
}>, import("@thestralui/core").StaticConfigPublic>;
export declare const ListItem: import("@thestralui/core").Combined<import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").StackNonStyleProps, "maxFontSizeMultiplier" | "noTextWrap" | "onLayout" | "size" | "textProps" | ("color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection") | keyof {
    dir?: 'ltr' | 'rtl';
    native?: import("@thestralui/core").NativeValue<'mobile' | 'ios' | 'android'>;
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
}> & Partial<Pick<import("@thestralui/core").TextStyle, "color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection">> & Pick<import("@thestralui/core").WithShorthands<Partial<Pick<import("@thestralui/core").TextStyle, "color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection">>>, never> & {
    maxFontSizeMultiplier?: number;
    textProps?: Partial<import("@thestralui/text").SizableTextProps>;
    noTextWrap?: boolean;
} & {
    dir?: 'ltr' | 'rtl';
    native?: import("@thestralui/core").NativeValue<'mobile' | 'ios' | 'android'>;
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
    color?: import("@thestralui/core").ColorTokens | string;
    size?: string | boolean;
}, import("@thestralui/core").StackStyleBase, Omit<{
    active?: boolean | undefined;
    disabled?: boolean | undefined;
    size?: string | boolean | undefined;
    variant?: "outlined" | undefined;
}, "maxFontSizeMultiplier" | "noTextWrap" | "onLayout" | "size" | "textProps" | ("color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection") | keyof {
    dir?: 'ltr' | 'rtl';
    native?: import("@thestralui/core").NativeValue<'mobile' | 'ios' | 'android'>;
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
}>, import("@thestralui/core").StaticConfigPublic>, {
    Apply: import("react").Provider<{
        size?: string | boolean;
        variant?: 'outlined';
        color?: import("@thestralui/core").ColorTokens | string;
    }> & import("react").ProviderExoticComponent<Partial<{
        size?: string | boolean;
        variant?: 'outlined';
        color?: import("@thestralui/core").ColorTokens | string;
    }> & {
        children?: import("react").ReactNode;
        scope?: string;
    }>;
    Frame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").StackNonStyleProps, import("@thestralui/core").StackStyleBase, {
        active?: boolean | undefined;
        disabled?: boolean | undefined;
        size?: string | boolean | undefined;
        variant?: "outlined" | undefined;
    }, import("@thestralui/core").StaticConfigPublic>;
    Icon: typeof ListItemIcon;
    Subtitle: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, import("@thestralui/core").TextNonStyleProps, import("@thestralui/core").TextStylePropsBase, {
        size?: string | number | boolean | undefined;
        variant?: "outlined" | undefined;
    }, import("@thestralui/core").StaticConfigPublic>;
    Text: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, import("@thestralui/core").TextNonStyleProps, import("@thestralui/core").TextStylePropsBase, {
        size?: string | number | boolean | undefined;
        variant?: "outlined" | undefined;
    }, import("@thestralui/core").StaticConfigPublic>;
    Title: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, import("@thestralui/core").TextNonStyleProps, import("@thestralui/core").TextStylePropsBase, {
        size?: string | number | boolean | undefined;
        variant?: "outlined" | undefined;
    }, import("@thestralui/core").StaticConfigPublic>;
}>;
export type ListItemProps = GetProps<typeof ListItemComponent>;
export {};
//# sourceMappingURL=ListItem.d.ts.map