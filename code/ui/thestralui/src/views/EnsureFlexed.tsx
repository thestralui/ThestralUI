import { Text, styled } from '@thestralui/core'

// expands flex elements when they should push a far as they "want" naturally

export const EnsureFlexed = styled(Text, {
  'aria-hidden': true,
  opacity: 0,
  lineHeight: 0,
  height: 0,
  display: 'flex',
  fontSize: '9xl',
  children: 'w'.repeat(40),
  pointerEvents: 'none',
})
