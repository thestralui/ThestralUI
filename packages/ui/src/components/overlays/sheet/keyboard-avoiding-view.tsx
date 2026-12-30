import { styled } from '../../../styling/styled'
import { type RNThestralUIViewNonStyleProps } from '../../../styling/types/native-view'
import {
  type GetProps,
  type StackStyleBase,
  type StaticConfigPublic,
  type TamaDefer,
  type ThestralUIComponent,
  type ThestralUIElement,
} from '../../../styling/types/types'
import { YStack } from '../../layout/stack'
import type { ReactNode } from 'react'

type ContainerProps = Omit<
  RNThestralUIViewNonStyleProps,
  'children' | 'rel' | 'download'
> & {
  children?: ReactNode
  rel?: string
  download?: boolean | string
}

export const KeyboardAvoidingView: ThestralUIComponent<
  TamaDefer,
  ThestralUIElement,
  ContainerProps,
  StackStyleBase,
  { includeBottomSafeArea?: boolean },
  StaticConfigPublic
> = styled(
  YStack,
  {
    displayName: 'KeyboardAvoidingView',
    flex: 1,
    variants: {
      includeBottomSafeArea: { true: {}, false: {} },
    },
  },
  // The compiler evaluates this portable descriptor for both targets. On a
  // device, the matching host tracks the keyboard and owns the safe area.
  { neverFlatten: 'native' }
)

export type KeyboardAvoidingViewProps = GetProps<typeof KeyboardAvoidingView>
