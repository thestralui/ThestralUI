import { View, styled } from '@thestralui/core'

/**
 * @summary A view that arranges its children in a vertical line.
 * @see — Docs https://github.com/roopism/thestralUI
 */
export const YStack = styled(View, {
  flexDirection: 'column',
})

YStack['displayName'] = 'YStack'
