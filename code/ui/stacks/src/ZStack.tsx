import { styled } from '@thestralui/core'
import { YStack } from './YStack'

/**
 * @summary A view that stacks its children on top of each other.
 * @see — Docs https://github.com/roopism/thestralUI
 */
export const ZStack = styled(
  YStack,
  {
    position: 'relative',
  },
  {
    neverFlatten: true,
    isZStack: true,
  }
)

ZStack['displayName'] = 'ZStack'
