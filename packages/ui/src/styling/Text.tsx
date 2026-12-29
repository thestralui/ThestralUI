'use client'

import { createComponent } from './createComponent'
import { textStaticConfig } from './textStaticConfig'
import type {
  ThestralUITextElement,
  TextNonStyleProps,
  TextProps,
  TextStylePropsBase,
} from './types/types'

export type Text = ThestralUITextElement

export const Text = createComponent<
  TextProps,
  Text,
  TextNonStyleProps,
  TextStylePropsBase
>({ ...textStaticConfig, displayName: 'Text' })
