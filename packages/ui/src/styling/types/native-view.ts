import type { ComponentRef, FocusEvent } from 'react'
import type { RNTextProps, RNViewProps } from './RNExclusiveTypes'
import type {
  StackNonStyleProps,
  StackStyleBase,
  TextProps,
  TextNonStyleProps,
  TextStylePropsBase,
  TamaDefer,
  ThestralUIComponent,
  ThestralUIElement,
  ThestralUITextElement,
} from './types'

export type RNThestralUIViewNonStyleProps = StackNonStyleProps &
  Omit<RNViewProps, keyof StackNonStyleProps>

type FrameFocusEvent<K extends 'onBlurCapture' | 'onFocusCapture'> =
  | FocusEvent<ComponentRef<'span'>>
  | Parameters<NonNullable<StackNonStyleProps[K]>>[0]

export interface FrameFocusCaptureProps {
  onBlurCapture?(event: FrameFocusEvent<'onBlurCapture'>): void
  onFocusCapture?(event: FrameFocusEvent<'onFocusCapture'>): void
}

// The installed core facade adds renderer events to the styled primitives.
import { View as webView } from '../View'
import { Text as webText } from '../Text'
export const View = webView as unknown as ThestralUIComponent<
  TamaDefer,
  ThestralUIElement,
  RNThestralUIViewNonStyleProps,
  StackStyleBase,
  {}
>
export const Text = webText as unknown as ThestralUIComponent<
  TamaDefer,
  ThestralUITextElement,
  TextNonStyleProps & Omit<RNTextProps, keyof TextProps>,
  TextStylePropsBase,
  {}
>
export type { ViewProps, ViewStyle, ViewStylePropsBase, ViewNonStyleProps } from '../View'
export type { TextProps } from './types'
export type View = ThestralUIElement
export type Text = ThestralUITextElement
