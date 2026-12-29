import { type ButtonIconProps as ButtonBehaviorIconProps } from './index.js';
import { type ComponentSize, type FlatStyleValue, type WithDeclaredVariants, type GetProps, type ThemeProps } from '../../../styling/types/types.js';
export type ButtonSize = ComponentSize | boolean;
declare const ButtonFrameBase: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/types.js").StackNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
    circular?: boolean | undefined;
    disabled?: boolean | undefined;
    size?: ButtonSize | undefined;
    variant?: "bordered" | "destructive" | "filled" | "glass" | "outlined" | "plain" | "quiet" | "soft" | "text" | "tinted" | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const ButtonFrame: WithDeclaredVariants<typeof ButtonFrameBase, 'variant'>;
export declare const ButtonText: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, import("../../../styling/types/types.js").TextNonStyleProps, import("../../../styling/types/types.js").TextStylePropsBase, {
    size?: ButtonSize | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const ButtonIcon: ({ size, ...props }: ButtonBehaviorIconProps) => React.JSX.Element;
declare const ButtonComponent: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps & {
    variant?: import("../../../styling/types/types.js").FlatClauseString | NonNullable<"bordered" | "destructive" | "filled" | "glass" | "outlined" | "plain" | "quiet" | "soft" | "text" | "tinted" | undefined> | import("../../../styling/types/types.js").FlatStyleObject<NonNullable<"bordered" | "destructive" | "filled" | "glass" | "outlined" | "plain" | "quiet" | "soft" | "text" | "tinted" | undefined>> | undefined;
}, "maxFontSizeMultiplier" | "noTextWrap" | "onLayout" | "size" | "textProps" | "theme" | ("color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection") | keyof {
    children?: import("react").ReactNode;
    native?: import("@thestralui/core/controls/platform").NativeValue<'mobile' | 'ios' | 'android'>;
    systemImage?: string;
    disabled?: boolean;
    render?: import("../../../styling/types/types.js").ThestralUIComponentPropsBaseBase['render'];
    icon?: "check" | "close" | "down" | "left" | "minus" | "more" | "plus" | "right" | "up" | import("react").JSX.Element | import("react").FunctionComponent<{
        color?: any;
        size?: any;
    }> | ((props: {
        color?: any;
        size?: any;
    }) => import("react").ReactNode) | null;
    iconAfter?: "check" | "close" | "down" | "left" | "minus" | "more" | "plus" | "right" | "up" | import("react").JSX.Element | import("react").FunctionComponent<{
        color?: any;
        size?: any;
    }> | ((props: {
        color?: any;
        size?: any;
    }) => import("react").ReactNode) | null;
    iconSize?: number;
    scaleIcon?: number;
} | keyof {
    id?: string;
    title?: string;
    'aria-label'?: string;
    'aria-labelledby'?: string;
    accessibilityLabel?: string;
    accessibilityLabelledBy?: string | string[];
    type?: 'submit' | 'reset' | 'button';
    form?: string;
    formAction?: string;
    formEncType?: string;
    formMethod?: string;
    formNoValidate?: boolean;
    formTarget?: string;
    name?: string;
    value?: string | readonly string[] | number;
}> & Partial<Pick<import("../../../styling/types/types.js").TextStyle, "color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection">> & Pick<import("../../../styling/types/types.js").WithShorthands<Partial<Pick<import("../../../styling/types/types.js").TextStyle, "color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection">>>, never> & {
    maxFontSizeMultiplier?: number;
    textProps?: Partial<import("../../typography/text/index.js").SizableTextProps>;
    noTextWrap?: boolean;
} & {
    children?: import("react").ReactNode;
    native?: import("@thestralui/core/controls/platform").NativeValue<'mobile' | 'ios' | 'android'>;
    systemImage?: string;
    disabled?: boolean;
    render?: import("../../../styling/types/types.js").ThestralUIComponentPropsBaseBase['render'];
    icon?: "check" | "close" | "down" | "left" | "minus" | "more" | "plus" | "right" | "up" | import("react").JSX.Element | import("react").FunctionComponent<{
        color?: any;
        size?: any;
    }> | ((props: {
        color?: any;
        size?: any;
    }) => import("react").ReactNode) | null;
    iconAfter?: "check" | "close" | "down" | "left" | "minus" | "more" | "plus" | "right" | "up" | import("react").JSX.Element | import("react").FunctionComponent<{
        color?: any;
        size?: any;
    }> | ((props: {
        color?: any;
        size?: any;
    }) => import("react").ReactNode) | null;
    iconSize?: number;
    scaleIcon?: number;
} & {
    id?: string;
    title?: string;
    'aria-label'?: string;
    'aria-labelledby'?: string;
    accessibilityLabel?: string;
    accessibilityLabelledBy?: string | string[];
    type?: 'submit' | 'reset' | 'button';
    form?: string;
    formAction?: string;
    formEncType?: string;
    formMethod?: string;
    formNoValidate?: boolean;
    formTarget?: string;
    name?: string;
    value?: string | readonly string[] | number;
} & Pick<import("../../../styling/types/RNExclusiveTypes.js").RNViewProps, "onLayout"> & {
    size?: FlatStyleValue<ButtonSize>;
    theme?: ThemeProps['name'];
}, import("../../../styling/types/types.js").StackStyleBase, Omit<Omit<{
    circular?: boolean | undefined;
    disabled?: boolean | undefined;
    size?: ButtonSize | undefined;
    variant?: "bordered" | "destructive" | "filled" | "glass" | "outlined" | "plain" | "quiet" | "soft" | "text" | "tinted" | undefined;
}, "variant">, "maxFontSizeMultiplier" | "noTextWrap" | "onLayout" | "size" | "textProps" | "theme" | ("color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection") | keyof {
    children?: import("react").ReactNode;
    native?: import("@thestralui/core/controls/platform").NativeValue<'mobile' | 'ios' | 'android'>;
    systemImage?: string;
    disabled?: boolean;
    render?: import("../../../styling/types/types.js").ThestralUIComponentPropsBaseBase['render'];
    icon?: "check" | "close" | "down" | "left" | "minus" | "more" | "plus" | "right" | "up" | import("react").JSX.Element | import("react").FunctionComponent<{
        color?: any;
        size?: any;
    }> | ((props: {
        color?: any;
        size?: any;
    }) => import("react").ReactNode) | null;
    iconAfter?: "check" | "close" | "down" | "left" | "minus" | "more" | "plus" | "right" | "up" | import("react").JSX.Element | import("react").FunctionComponent<{
        color?: any;
        size?: any;
    }> | ((props: {
        color?: any;
        size?: any;
    }) => import("react").ReactNode) | null;
    iconSize?: number;
    scaleIcon?: number;
} | keyof {
    id?: string;
    title?: string;
    'aria-label'?: string;
    'aria-labelledby'?: string;
    accessibilityLabel?: string;
    accessibilityLabelledBy?: string | string[];
    type?: 'submit' | 'reset' | 'button';
    form?: string;
    formAction?: string;
    formEncType?: string;
    formMethod?: string;
    formNoValidate?: boolean;
    formTarget?: string;
    name?: string;
    value?: string | readonly string[] | number;
}>, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const Button: import("../../../styling/withStaticProperties.js").Combined<import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/types.js").StackNonStyleProps & {
    variant?: import("../../../styling/types/types.js").FlatClauseString | NonNullable<"bordered" | "destructive" | "filled" | "glass" | "outlined" | "plain" | "quiet" | "soft" | "text" | "tinted" | undefined> | import("../../../styling/types/types.js").FlatStyleObject<NonNullable<"bordered" | "destructive" | "filled" | "glass" | "outlined" | "plain" | "quiet" | "soft" | "text" | "tinted" | undefined>> | undefined;
}, "maxFontSizeMultiplier" | "noTextWrap" | "onLayout" | "size" | "textProps" | "theme" | ("color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection") | keyof {
    children?: import("react").ReactNode;
    native?: import("@thestralui/core/controls/platform").NativeValue<'mobile' | 'ios' | 'android'>;
    systemImage?: string;
    disabled?: boolean;
    render?: import("../../../styling/types/types.js").ThestralUIComponentPropsBaseBase['render'];
    icon?: "check" | "close" | "down" | "left" | "minus" | "more" | "plus" | "right" | "up" | import("react").JSX.Element | import("react").FunctionComponent<{
        color?: any;
        size?: any;
    }> | ((props: {
        color?: any;
        size?: any;
    }) => import("react").ReactNode) | null;
    iconAfter?: "check" | "close" | "down" | "left" | "minus" | "more" | "plus" | "right" | "up" | import("react").JSX.Element | import("react").FunctionComponent<{
        color?: any;
        size?: any;
    }> | ((props: {
        color?: any;
        size?: any;
    }) => import("react").ReactNode) | null;
    iconSize?: number;
    scaleIcon?: number;
} | keyof {
    id?: string;
    title?: string;
    'aria-label'?: string;
    'aria-labelledby'?: string;
    accessibilityLabel?: string;
    accessibilityLabelledBy?: string | string[];
    type?: 'submit' | 'reset' | 'button';
    form?: string;
    formAction?: string;
    formEncType?: string;
    formMethod?: string;
    formNoValidate?: boolean;
    formTarget?: string;
    name?: string;
    value?: string | readonly string[] | number;
}> & Partial<Pick<import("../../../styling/types/types.js").TextStyle, "color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection">> & Pick<import("../../../styling/types/types.js").WithShorthands<Partial<Pick<import("../../../styling/types/types.js").TextStyle, "color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection">>>, never> & {
    maxFontSizeMultiplier?: number;
    textProps?: Partial<import("../../typography/text/index.js").SizableTextProps>;
    noTextWrap?: boolean;
} & {
    children?: import("react").ReactNode;
    native?: import("@thestralui/core/controls/platform").NativeValue<'mobile' | 'ios' | 'android'>;
    systemImage?: string;
    disabled?: boolean;
    render?: import("../../../styling/types/types.js").ThestralUIComponentPropsBaseBase['render'];
    icon?: "check" | "close" | "down" | "left" | "minus" | "more" | "plus" | "right" | "up" | import("react").JSX.Element | import("react").FunctionComponent<{
        color?: any;
        size?: any;
    }> | ((props: {
        color?: any;
        size?: any;
    }) => import("react").ReactNode) | null;
    iconAfter?: "check" | "close" | "down" | "left" | "minus" | "more" | "plus" | "right" | "up" | import("react").JSX.Element | import("react").FunctionComponent<{
        color?: any;
        size?: any;
    }> | ((props: {
        color?: any;
        size?: any;
    }) => import("react").ReactNode) | null;
    iconSize?: number;
    scaleIcon?: number;
} & {
    id?: string;
    title?: string;
    'aria-label'?: string;
    'aria-labelledby'?: string;
    accessibilityLabel?: string;
    accessibilityLabelledBy?: string | string[];
    type?: 'submit' | 'reset' | 'button';
    form?: string;
    formAction?: string;
    formEncType?: string;
    formMethod?: string;
    formNoValidate?: boolean;
    formTarget?: string;
    name?: string;
    value?: string | readonly string[] | number;
} & Pick<import("../../../styling/types/RNExclusiveTypes.js").RNViewProps, "onLayout"> & {
    size?: FlatStyleValue<ButtonSize>;
    theme?: ThemeProps['name'];
}, import("../../../styling/types/types.js").StackStyleBase, Omit<Omit<{
    circular?: boolean | undefined;
    disabled?: boolean | undefined;
    size?: ButtonSize | undefined;
    variant?: "bordered" | "destructive" | "filled" | "glass" | "outlined" | "plain" | "quiet" | "soft" | "text" | "tinted" | undefined;
}, "variant">, "maxFontSizeMultiplier" | "noTextWrap" | "onLayout" | "size" | "textProps" | "theme" | ("color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection") | keyof {
    children?: import("react").ReactNode;
    native?: import("@thestralui/core/controls/platform").NativeValue<'mobile' | 'ios' | 'android'>;
    systemImage?: string;
    disabled?: boolean;
    render?: import("../../../styling/types/types.js").ThestralUIComponentPropsBaseBase['render'];
    icon?: "check" | "close" | "down" | "left" | "minus" | "more" | "plus" | "right" | "up" | import("react").JSX.Element | import("react").FunctionComponent<{
        color?: any;
        size?: any;
    }> | ((props: {
        color?: any;
        size?: any;
    }) => import("react").ReactNode) | null;
    iconAfter?: "check" | "close" | "down" | "left" | "minus" | "more" | "plus" | "right" | "up" | import("react").JSX.Element | import("react").FunctionComponent<{
        color?: any;
        size?: any;
    }> | ((props: {
        color?: any;
        size?: any;
    }) => import("react").ReactNode) | null;
    iconSize?: number;
    scaleIcon?: number;
} | keyof {
    id?: string;
    title?: string;
    'aria-label'?: string;
    'aria-labelledby'?: string;
    accessibilityLabel?: string;
    accessibilityLabelledBy?: string | string[];
    type?: 'submit' | 'reset' | 'button';
    form?: string;
    formAction?: string;
    formEncType?: string;
    formMethod?: string;
    formNoValidate?: boolean;
    formTarget?: string;
    name?: string;
    value?: string | readonly string[] | number;
}>, import("../../../styling/types/types.js").StaticConfigPublic>, {
    Frame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/types.js").StackNonStyleProps & {
        variant?: import("../../../styling/types/types.js").FlatClauseString | NonNullable<"bordered" | "destructive" | "filled" | "glass" | "outlined" | "plain" | "quiet" | "soft" | "text" | "tinted" | undefined> | import("../../../styling/types/types.js").FlatStyleObject<NonNullable<"bordered" | "destructive" | "filled" | "glass" | "outlined" | "plain" | "quiet" | "soft" | "text" | "tinted" | undefined>> | undefined;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{
        circular?: boolean | undefined;
        disabled?: boolean | undefined;
        size?: ButtonSize | undefined;
        variant?: "bordered" | "destructive" | "filled" | "glass" | "outlined" | "plain" | "quiet" | "soft" | "text" | "tinted" | undefined;
    }, "variant">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Icon: typeof ButtonIcon;
    Text: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, import("../../../styling/types/types.js").TextNonStyleProps, import("../../../styling/types/types.js").TextStylePropsBase, {
        size?: ButtonSize | undefined;
    }, import("../../../styling/types/types.js").StaticConfigPublic>;
}>;
export type ButtonProps = GetProps<typeof ButtonComponent>;
export {};
//# sourceMappingURL=button.skin.d.ts.map