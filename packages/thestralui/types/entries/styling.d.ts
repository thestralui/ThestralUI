export { createRefComponent, type RefProp } from '@thestralui/ui/runtime/refs/index';
export * from '../setup/styling/index.js';
export { getPressLabelProps } from '@thestralui/ui/behaviors/accessibility/getPressLabelProps';
export { MessageProvider, useMessages, type MessageCatalog, } from '@thestralui/ui/behaviors/messages/MessageProvider';
import type { StackNonStyleProps, StackStyleBase, TamaDefer, ThestralUIComponent, ThestralUIElement, ThestralUITextElement, TextNonStyleProps, TextProps, TextStylePropsBase } from '../setup/styling/index.js';
import type { FocusEvent } from 'react';
import type { RNTextProps, RNViewProps } from '../setup/reactNativeTypes.js';
export { LayoutMeasurementController, registerLayoutNode, type LayoutEvent, } from '../setup/layout/index.js';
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
export * from '../setup/reactNativeTypes.js';
export { createThestralUI, installThestralUIConfig, ThestralUIProvider, } from '../setup/runtime.js';
export type View = ThestralUIElement;
export type Text = ThestralUITextElement;
export declare const View: RNThestralUIView;
export declare const Text: RNThestralUIText;
export * from '@thestralui/ui/styling/theme/variables';
export * from '../setup/static-resolve.js';
export { createFont, matchMedia, type AnimationsConfig, type MediaStyleObject, type StyleObject, } from '../setup/styling/index.js';
export * from '../setup/properties/index.js';
export * from '../setup/constants/index.js';
export * from '../setup/media/index.js';
export * from '@thestralui/ui/styling/typography/typography';
export { htmlTemplates } from '@thestralui/ui/styling/html/htmlHosts';
export * from '@thestralui/ui/styling/tokens/index';
export * from '@thestralui/ui/styling/typography/size/index';
export { themed } from '@thestralui/ui/components/media/icon/themed';
export type { IconProps, IconStyleProps, NonStyleProps, } from '@thestralui/ui/components/media/icon/IconProps';
export { normalizeCSSColor, rgba, isKnownColorName, } from '@thestralui/core/color/normalize';
export { controlTextSize } from '@thestralui/ui/components/control-text-size';
export { addFont } from '@thestralui/ui/styling/theme/addFont';
export { getFontSized, type GetFontSizedInput, } from '@thestralui/ui/styling/typography/get-font-sized';
export * from '@thestralui/ui/styling/theme/index';
export { createThemeUpdateState } from '@thestralui/ui/styling/theme/inlineTheme';
//# sourceMappingURL=styling.d.ts.map