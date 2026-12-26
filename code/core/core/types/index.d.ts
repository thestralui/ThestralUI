export { createRefComponent, type RefProp } from '@thestralui/compose-refs';
export * from '@thestralui/web';
export { getPressLabelProps } from './getPressLabelProps.js';
export { MessageProvider, useMessages, type MessageCatalog } from './MessageProvider.js';
import type { StackNonStyleProps, StackStyleBase, TamaDefer, ThestralUIComponent, ThestralUIElement, ThestralUITextElement, TextNonStyleProps, TextProps, TextStylePropsBase } from '@thestralui/web';
import type { FocusEvent } from 'react';
import type { RNTextProps, RNViewProps } from './reactNativeTypes.js';
export { LayoutMeasurementController, registerLayoutNode, type LayoutEvent, } from '@thestralui/use-element-layout';
type RNExclusiveViewProps = Omit<RNViewProps, keyof StackNonStyleProps>;
export interface RNThestralUIViewNonStyleProps extends StackNonStyleProps, RNExclusiveViewProps {
}
type FrameFocusEvent<K extends 'onBlurCapture' | 'onFocusCapture'> = FocusEvent<HTMLElement> | Parameters<NonNullable<StackNonStyleProps[K]>>[0];
export interface FrameFocusCaptureProps {
    onBlurCapture?(event: FrameFocusEvent<'onBlurCapture'>): void;
    onFocusCapture?(event: FrameFocusEvent<'onFocusCapture'>): void;
}
type RNThestralUIView = ThestralUIComponent<TamaDefer, ThestralUIElement, RNThestralUIViewNonStyleProps, StackStyleBase, {}>;
type RNExclusiveTextProps = Omit<RNTextProps, keyof TextProps>;
export interface RNThestralUITextNonStyleProps extends TextNonStyleProps, RNExclusiveTextProps {
}
type RNThestralUIText = ThestralUIComponent<TamaDefer, ThestralUITextElement, RNThestralUITextNonStyleProps, TextStylePropsBase, {}>;
export * from './reactNativeTypes.js';
export { createThestralUI, ThestralUIProvider } from './runtime.js';
export declare const View: RNThestralUIView;
export declare const Text: RNThestralUIText;
//# sourceMappingURL=index.d.ts.map