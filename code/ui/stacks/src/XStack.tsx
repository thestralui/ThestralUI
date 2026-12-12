import { View, styled } from '@thestralui/core'

/**
 * @summary A view that arranges its children in a horizontal line.
 * @see — Docs https://github.com/roopism/thestralUI
 */
export const XStack = styled(View, {
  flexDirection: 'row',
})

XStack['displayName'] = 'XStack'
