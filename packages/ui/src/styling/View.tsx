'use client'

import { viewStaticConfig } from './viewStaticConfig'

import { createComponent } from './createComponent'
import type {
  StackNonStyleProps,
  StackStyle,
  StackStyleBase,
  ThestralUIElement,
} from './types/types'

export type View = ThestralUIElement
export type ViewNonStyleProps = StackNonStyleProps
export type ViewStylePropsBase = StackStyleBase
export type ViewStyle = StackStyle
export type ViewProps = ViewNonStyleProps & ViewStyle

export const View = createComponent<
  ViewProps,
  View,
  ViewNonStyleProps,
  ViewStylePropsBase
>({ ...viewStaticConfig, displayName: 'View' })
