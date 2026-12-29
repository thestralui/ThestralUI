'use client'

import type { ReactNode } from 'react'
import {
  Text as BaseText,
  View as BaseView,
  type TextProps,
  type ViewProps,
  type ThestralUIComponent,
  type TextNonStyleProps,
  type TextStylePropsBase,
  type StackNonStyleProps,
  type StackStyleBase,
} from '../styling/index'

type WithChildren<Props> = Omit<Props, 'children'> & { children?: ReactNode }

export type View = BaseView
export const View: ThestralUIComponent<
  WithChildren<ViewProps>,
  View,
  WithChildren<StackNonStyleProps>,
  StackStyleBase
> = BaseView

export type Text = BaseText
export const Text: ThestralUIComponent<
  WithChildren<TextProps>,
  Text,
  WithChildren<TextNonStyleProps>,
  TextStylePropsBase
> = BaseText
