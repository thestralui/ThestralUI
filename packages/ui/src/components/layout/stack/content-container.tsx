'use client'

import { isWeb } from '../../../runtime/environment'
import { styled } from '../../../styling/styled'
import { type RNThestralUIViewNonStyleProps } from '../../../styling/types/native-view'
import {
  type StackStyleBase,
  type StaticConfigPublic,
  type TamaDefer,
  type ThestralUIComponent,
  type ThestralUIElement,
} from '../../../styling/types/types'
import type { ReactNode } from 'react'

import { YStack } from './stack.parts'

import { contentColumnStyle } from './content-column-style'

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
