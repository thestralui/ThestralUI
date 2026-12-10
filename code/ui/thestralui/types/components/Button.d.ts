import { type ButtonIconProps as ButtonBehaviorIconProps } from '@thestralui/button';
import { type ComponentSize, type GetProps, type ThemeProps } from '@thestralui/core';
import type React from 'react';
export type ButtonSize = ComponentSize | boolean;
export declare const ButtonFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").StackNonStyleProps, import("@thestralui/core").StackStyleBase, {
    circular?: boolean | undefined;
    disabled?: boolean | undefined;
    size?: ButtonSize | undefined;
    variant?: "outlined" | "quiet" | "soft" | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export declare const ButtonText: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, import("@thestralui/core").TextNonStyleProps, import("@thestralui/core").TextStylePropsBase, {
    size?: ButtonSize | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export declare const ButtonIcon: ({ size, ...props }: ButtonBehaviorIconProps) => React.JSX.Element;
declare const ButtonComponent: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").StackNonStyleProps, "maxFontSizeMultiplier" | "noTextWrap" | "onLayout" | "size" | "textProps" | "theme" | ("color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection") | keyof {
    children?: React.ReactNode;
    disabled?: boolean;
    render?: import("@thestralui/core").ThestralUIComponentPropsBaseBase['render'];
    icon?: React.JSX.Element | React.FunctionComponent<{
        color?: any;
        size?: any;
    }> | ((props: {
        color?: any;
        size?: any;
    }) => React.ReactNode) | null;
    iconAfter?: React.JSX.Element | React.FunctionComponent<{
        color?: any;
        size?: any;
    }> | ((props: {
        color?: any;
        size?: any;
    }) => React.ReactNode) | null;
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
}> & Partial<Pick<import("@thestralui/core").TextStyle, "color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection">> & Pick<import("@thestralui/core").WithShorthands<Partial<Pick<import("@thestralui/core").TextStyle, "color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection">>>, never> & {
    maxFontSizeMultiplier?: number;
    textProps?: Partial<import("@thestralui/text").SizableTextProps>;
    noTextWrap?: boolean;
} & {
    children?: React.ReactNode;
    disabled?: boolean;
    render?: import("@thestralui/core").ThestralUIComponentPropsBaseBase['render'];
    icon?: React.JSX.Element | React.FunctionComponent<{
        color?: any;
        size?: any;
    }> | ((props: {
        color?: any;
        size?: any;
    }) => React.ReactNode) | null;
    iconAfter?: React.JSX.Element | React.FunctionComponent<{
        color?: any;
        size?: any;
    }> | ((props: {
        color?: any;
        size?: any;
    }) => React.ReactNode) | null;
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
} & Pick<import("@thestralui/core").RNViewProps, "onLayout"> & {
    size?: ButtonSize;
    theme?: ThemeProps['name'];
}, import("@thestralui/core").StackStyleBase, Omit<{
    circular?: boolean | undefined;
    disabled?: boolean | undefined;
    size?: ButtonSize | undefined;
    variant?: "outlined" | "quiet" | "soft" | undefined;
}, "maxFontSizeMultiplier" | "noTextWrap" | "onLayout" | "size" | "textProps" | "theme" | ("color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection") | keyof {
    children?: React.ReactNode;
    disabled?: boolean;
    render?: import("@thestralui/core").ThestralUIComponentPropsBaseBase['render'];
    icon?: React.JSX.Element | React.FunctionComponent<{
        color?: any;
        size?: any;
    }> | ((props: {
        color?: any;
        size?: any;
    }) => React.ReactNode) | null;
    iconAfter?: React.JSX.Element | React.FunctionComponent<{
        color?: any;
        size?: any;
    }> | ((props: {
        color?: any;
        size?: any;
    }) => React.ReactNode) | null;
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
}>, import("@thestralui/core").StaticConfigPublic>;
export declare const Button: import("@thestralui/core").Combined<import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").StackNonStyleProps, "maxFontSizeMultiplier" | "noTextWrap" | "onLayout" | "size" | "textProps" | "theme" | ("color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection") | keyof {
    children?: React.ReactNode;
    disabled?: boolean;
    render?: import("@thestralui/core").ThestralUIComponentPropsBaseBase['render'];
    icon?: React.JSX.Element | React.FunctionComponent<{
        color?: any;
        size?: any;
    }> | ((props: {
        color?: any;
        size?: any;
    }) => React.ReactNode) | null;
    iconAfter?: React.JSX.Element | React.FunctionComponent<{
        color?: any;
        size?: any;
    }> | ((props: {
        color?: any;
        size?: any;
    }) => React.ReactNode) | null;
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
}> & Partial<Pick<import("@thestralui/core").TextStyle, "color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection">> & Pick<import("@thestralui/core").WithShorthands<Partial<Pick<import("@thestralui/core").TextStyle, "color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection">>>, never> & {
    maxFontSizeMultiplier?: number;
    textProps?: Partial<import("@thestralui/text").SizableTextProps>;
    noTextWrap?: boolean;
} & {
    children?: React.ReactNode;
    disabled?: boolean;
    render?: import("@thestralui/core").ThestralUIComponentPropsBaseBase['render'];
    icon?: React.JSX.Element | React.FunctionComponent<{
        color?: any;
        size?: any;
    }> | ((props: {
        color?: any;
        size?: any;
    }) => React.ReactNode) | null;
    iconAfter?: React.JSX.Element | React.FunctionComponent<{
        color?: any;
        size?: any;
    }> | ((props: {
        color?: any;
        size?: any;
    }) => React.ReactNode) | null;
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
} & Pick<import("@thestralui/core").RNViewProps, "onLayout"> & {
    size?: ButtonSize;
    theme?: ThemeProps['name'];
}, import("@thestralui/core").StackStyleBase, Omit<{
    circular?: boolean | undefined;
    disabled?: boolean | undefined;
    size?: ButtonSize | undefined;
    variant?: "outlined" | "quiet" | "soft" | undefined;
}, "maxFontSizeMultiplier" | "noTextWrap" | "onLayout" | "size" | "textProps" | "theme" | ("color" | "ellipsis" | "font" | "fontFamily" | "fontSize" | "fontStyle" | "fontVariant" | "fontVariationSettings" | "fontWeight" | "letterSpacing" | "lineHeight" | "numberOfLines" | "textAlign" | "textDecoration" | "textDecorationColor" | "textDecorationDistance" | "textDecorationLine" | "textDecorationStyle" | "textOverflow" | "textShadow" | "textShadowColor" | "textShadowOffset" | "textShadowRadius" | "textTransform" | "userSelect" | "verticalAlign" | "whiteSpace" | "wordWrap" | "writingDirection") | keyof {
    children?: React.ReactNode;
    disabled?: boolean;
    render?: import("@thestralui/core").ThestralUIComponentPropsBaseBase['render'];
    icon?: React.JSX.Element | React.FunctionComponent<{
        color?: any;
        size?: any;
    }> | ((props: {
        color?: any;
        size?: any;
    }) => React.ReactNode) | null;
    iconAfter?: React.JSX.Element | React.FunctionComponent<{
        color?: any;
        size?: any;
    }> | ((props: {
        color?: any;
        size?: any;
    }) => React.ReactNode) | null;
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
}>, import("@thestralui/core").StaticConfigPublic>, {
    Frame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").StackNonStyleProps, import("@thestralui/core").StackStyleBase, {
        circular?: boolean | undefined;
        disabled?: boolean | undefined;
        size?: ButtonSize | undefined;
        variant?: "outlined" | "quiet" | "soft" | undefined;
    }, import("@thestralui/core").StaticConfigPublic>;
    Icon: typeof ButtonIcon;
    Text: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, import("@thestralui/core").TextNonStyleProps, import("@thestralui/core").TextStylePropsBase, {
        size?: ButtonSize | undefined;
    }, import("@thestralui/core").StaticConfigPublic>;
}>;
export type ButtonProps = GetProps<typeof ButtonComponent>;
export {};
//# sourceMappingURL=Button.d.ts.map