'use client'

import {
  isWeb,
  styled,
  type RNThestralUIViewNonStyleProps,
  type StackStyleBase,
  type StaticConfigPublic,
  type TamaDefer,
  type ThestralUIComponent,
  type ThestralUIElement,
} from '@thestralui/core'
import type { ReactNode } from 'react'

import { YStack } from './Stacks'

import { contentColumnStyle } from './contentColumnStyle'

type ContainerProps = Omit<
  RNThestralUIViewNonStyleProps,
  'children' | 'rel' | 'download'
> & {
  children?: ReactNode
  rel?: string
  download?: boolean | string
}

export const ContentContainer: ThestralUIComponent<
  TamaDefer,
  ThestralUIElement,
  ContainerProps,
  StackStyleBase,
  {},
  StaticConfigPublic
> = styled(YStack, {
  displayName: 'ContentContainer',
  ...contentColumnStyle,
  paddingHorizontal: isWeb ? contentColumnStyle.paddingHorizontal : 0,
})
