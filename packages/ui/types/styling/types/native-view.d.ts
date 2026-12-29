import type { ComponentRef, FocusEvent } from 'react';
import type { RNTextProps, RNViewProps } from './RNExclusiveTypes.js';
import type { StackNonStyleProps, StackStyleBase, TextProps, TextNonStyleProps, TextStylePropsBase, TamaDefer, ThestralUIComponent, ThestralUIElement, ThestralUITextElement } from './types.js';
export type RNThestralUIViewNonStyleProps = StackNonStyleProps & Omit<RNViewProps, keyof StackNonStyleProps>;
type FrameFocusEvent<K extends 'onBlurCapture' | 'onFocusCapture'> = FocusEvent<ComponentRef<'span'>> | Parameters<NonNullable<StackNonStyleProps[K]>>[0];
export interface FrameFocusCaptureProps {
    onBlurCapture?(event: FrameFocusEvent<'onBlurCapture'>): void;
    onFocusCapture?(event: FrameFocusEvent<'onFocusCapture'>): void;
}
export declare const View: ThestralUIComponent<TamaDefer, ThestralUIElement, RNThestralUIViewNonStyleProps, StackStyleBase, {}>;
export declare const Text: ThestralUIComponent<TamaDefer, ThestralUITextElement, TextNonStyleProps & Omit<RNTextProps, keyof TextProps>, TextStylePropsBase, {}>;
export type { ViewProps, ViewStyle, ViewStylePropsBase, ViewNonStyleProps } from '../View.js';
export type { TextProps } from './types.js';
export type View = ThestralUIElement;
export type Text = ThestralUITextElement;
//# sourceMappingURL=native-view.d.ts.map