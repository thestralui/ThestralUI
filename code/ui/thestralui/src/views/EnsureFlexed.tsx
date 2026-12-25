import { createStyledHOC, Text, styled, useConfiguration, isWeb } from '@thestralui/core'

// The containing box determines the available width. The web text run
// provides an intrinsic contribution when the parent itself is auto-sized.
const FlexMeasure = styled(Text, {
  'aria-hidden': true,
  opacity: 0,
  lineHeight: 0,
  height: 0,
  width: '100%',
  minWidth: 0,
  maxWidth: '100%',
  flexShrink: 1,
  overflow: 'hidden',
  display: 'flex',
  ...(isWeb && { children: 'w' }),
  pointerEvents: 'none',
})

export const EnsureFlexed = createStyledHOC(
  FlexMeasure,
  function EnsureFlexed(props, ref) {
    if (useConfiguration().inText) return null
    return <FlexMeasure {...props} ref={ref} />
  }
)
