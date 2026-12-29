// re-exports all of @thestralui/web just adds hooks
export { createRefComponent, type RefProp } from '@thestralui/ui/runtime/refs/index'
export * from '../setup/styling/index'
export { getPressLabelProps } from '@thestralui/ui/behaviors/accessibility/getPressLabelProps'
export {
  MessageProvider,
  useMessages,
  type MessageCatalog,
} from '@thestralui/ui/behaviors/messages/MessageProvider'

import type {
  StackNonStyleProps,
  StackStyleBase,
  TamaDefer,
  ThestralUIComponent,
  ThestralUIElement,
  ThestralUITextElement,
  TextNonStyleProps,
  TextProps,
  TextStylePropsBase,
} from '../setup/styling/index'
import { Text as WebText, View as WebView } from '../setup/styling/index'
import type { FocusEvent } from 'react'
import type { RNTextProps, RNViewProps } from '../setup/reactNativeTypes'

// helpful for usage outside of thestralui
export {
  LayoutMeasurementController,
  registerLayoutNode,
  type LayoutEvent,
} from '../setup/layout/index'

// adds extra types to View/Stack/Text:

type RNExclusiveViewProps = Omit<RNViewProps, keyof StackNonStyleProps>
export interface RNThestralUIViewNonStyleProps
  extends StackNonStyleProps, RNExclusiveViewProps {}

// Overlay content forwards focus captures to the host on each platform.
// Accept explicitly typed callbacks for either host without changing View.
type FrameFocusEvent<K extends 'onBlurCapture' | 'onFocusCapture'> =
  | FocusEvent<HTMLElement>
  | Parameters<NonNullable<StackNonStyleProps[K]>>[0]

export interface FrameFocusCaptureProps {
  onBlurCapture?(event: FrameFocusEvent<'onBlurCapture'>): void
  onFocusCapture?(event: FrameFocusEvent<'onFocusCapture'>): void
}

type RNThestralUIView = ThestralUIComponent<
  TamaDefer,
  ThestralUIElement,
  RNThestralUIViewNonStyleProps,
  StackStyleBase,
  {}
>

type RNExclusiveTextProps = Omit<RNTextProps, keyof TextProps>
export interface RNThestralUITextNonStyleProps
  extends TextNonStyleProps, RNExclusiveTextProps {}

type RNThestralUIText = ThestralUIComponent<
  TamaDefer,
  ThestralUITextElement,
  RNThestralUITextNonStyleProps,
  TextStylePropsBase,
  {}
>

// fixes issues with TS saying internal type usage is breaking
export * from '../setup/reactNativeTypes'

// the one platform setup path, shared with `thestralui/compiled`
export {
  createThestralUI,
  installThestralUIConfig,
  ThestralUIProvider,
} from '../setup/runtime'

// overwrite web versions:
// putting at the end ensures it overwrites in dist/cjs/index.js
export type View = ThestralUIElement
export type Text = ThestralUITextElement
export const View = WebView as any as RNThestralUIView
export const Text = WebText as any as RNThestralUIText

export * from '@thestralui/ui/styling/theme/variables'
export * from '../setup/static-resolve'
export {
  createFont,
  matchMedia,
  type AnimationsConfig,
  type MediaStyleObject,
  type StyleObject,
} from '../setup/styling/index'
export * from '../setup/properties/index'
export * from '../setup/constants/index'
export * from '../setup/media/index'
export * from '@thestralui/ui/styling/typography/typography'
export { htmlTemplates } from '@thestralui/ui/styling/html/htmlHosts'

export * from '@thestralui/ui/styling/tokens/index'
export * from '@thestralui/ui/styling/typography/size/index'
export { themed } from '@thestralui/ui/components/media/icon/themed'
export type {
  IconProps,
  IconStyleProps,
  NonStyleProps,
} from '@thestralui/ui/components/media/icon/IconProps'
export {
  normalizeCSSColor,
  rgba,
  isKnownColorName,
} from '@thestralui/core/color/normalize'
export { controlTextSize } from '@thestralui/ui/components/control-text-size'
export { addFont } from '@thestralui/ui/styling/theme/addFont'
export {
  getFontSized,
  type GetFontSizedInput,
} from '@thestralui/ui/styling/typography/get-font-sized'
export * from '@thestralui/ui/styling/theme/index'
export { createThemeUpdateState } from '@thestralui/ui/styling/theme/inlineTheme'
