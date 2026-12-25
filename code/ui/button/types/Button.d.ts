import { type NativeValue } from '@thestralui/core';
import { ControlSymbol } from '@thestralui/helpers-thestralui/ControlSymbol';
import type { TextParentStyles } from '@thestralui/text';
import { textParentProps } from '@thestralui/text';
import type { GetProps, RNViewProps, ThestralUIComponentPropsBaseBase } from '@thestralui/web';
import type { FunctionComponent, JSX, ReactNode } from 'react';
export declare const ButtonFrame: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, import("@thestralui/web").ThestralUIElement, import("@thestralui/web").StackNonStyleProps, import("@thestralui/web").StackStyleBase, {
    disabled?: boolean | undefined;
    variant?: "soft" | undefined;
}, import("@thestralui/web").StaticConfigPublic>;
export declare const ButtonText: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, import("@thestralui/web").ThestralUITextElement, import("@thestralui/web").TextNonStyleProps, import("@thestralui/web").TextStylePropsBase, {}, import("@thestralui/web").StaticConfigPublic>;
export type ButtonIconProps = {
    children: ReactNode;
    color?: string;
    scaleIcon?: number;
    size?: number;
};
type ButtonIconInput = React.ComponentProps<typeof ControlSymbol>['name'] | JSX.Element | FunctionComponent<{
    color?: any;
    size?: any;
}> | ((props: {
    color?: any;
    size?: any;
}) => ReactNode) | null;
declare function ThemedIcon({ children, color, scaleIcon, size, }: Omit<ButtonIconProps, 'children'> & {
    children: ReactNode | ButtonIconInput;
}): any;
export declare const ButtonIcon: (props: ButtonIconProps) => ReturnType<typeof ThemedIcon>;
/**
 * The props `useButton` reads and replaces. It hands the frame everything else
 * untouched, so this is exactly what its result omits.
 */
type ButtonConsumedProps = {
    children?: ReactNode;
    native?: NativeValue<'mobile' | 'ios' | 'android'>;
    /** Native symbol to use in place of a custom React icon. */
    systemImage?: string;
    disabled?: boolean;
    render?: ThestralUIComponentPropsBaseBase['render'];
    icon?: ButtonIconInput;
    iconAfter?: ButtonIconInput;
    iconSize?: number;
    scaleIcon?: number;
};
/** passed straight through to the rendered `<button>` */
type ButtonHTMLProps = {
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
};
export type ButtonBehaviorProps = TextParentStyles & ButtonConsumedProps & ButtonHTMLProps & Pick<RNViewProps, 'onLayout'>;
/**
 * What `useButton` returns: the caller's props minus the ones it consumed, plus
 * the ones it decides. Spelled out rather than cast, so a skin that spreads the
 * result onto a frame is type-checked on exactly what it will receive.
 */
export type UseButtonProps<Props> = Omit<Omit<Props, keyof TextParentStyles | keyof typeof textParentProps>, keyof ButtonConsumedProps> & {
    children: ReactNode;
    'aria-disabled'?: boolean;
    disabled?: boolean;
    render?: ThestralUIComponentPropsBaseBase['render'];
    tabIndex?: number;
};
export type UseButtonOptions = {
    Text?: any;
    iconColor?: string;
    iconSize?: number;
    textProps?: Record<string, unknown>;
};
/**
 * Button behavior: icon theming, wrapping bare children in a text, and the html
 * nesting rules. Flat text styles are partitioned in one pass and handed to the
 * wrapped text, with no style resolution hook or text context.
 */
export declare function useButton<Props extends ButtonBehaviorProps>(propsIn: Props, { Text, iconColor, iconSize: iconSizeOption, textProps: textPropsOption, }?: UseButtonOptions): {
    isNested: boolean;
    isNative?: boolean;
    props: UseButtonProps<Props>;
};
export type ButtonFrameProps = GetProps<typeof ButtonFrame>;
export {};
//# sourceMappingURL=Button.d.ts.map