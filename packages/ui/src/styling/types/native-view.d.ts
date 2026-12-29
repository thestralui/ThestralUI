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
export const View: ThestralUIComponent<
  TamaDefer,
  ThestralUIElement,
  RNThestralUIViewNonStyleProps,
  StackStyleBase,
  {}
>
export const Text: ThestralUIComponent<
  TamaDefer,
  ThestralUITextElement,
  TextNonStyleProps & Omit<RNTextProps, keyof TextProps>,
  TextStylePropsBase,
  {}
>
export type { ViewProps, ViewStyle, ViewStylePropsBase, ViewNonStyleProps } from '../View'
export type { TextProps } from '../Text'
export type View = ThestralUIElement
export type Text = ThestralUITextElement
