'use client'

import type { ReactNode } from 'react'
import { Text as BaseText } from '@thestralui/ui/styling/Text'
import { View as BaseView } from '@thestralui/ui/styling/View'
import type {
  TextProps,
  ViewProps,
  ThestralUIComponent,
  TextNonStyleProps,
  TextStylePropsBase,
  StackNonStyleProps,
  StackStyleBase,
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
