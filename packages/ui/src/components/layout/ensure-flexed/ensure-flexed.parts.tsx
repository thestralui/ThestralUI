'use client'

import { createStyledHOC } from '../../../styling/createStyledHOC'
import { Text } from '../../../styling/types/native-view'
import { styled } from '../../../styling/styled'
import { useConfiguration } from '../../../styling/ComponentContext'
import { isWeb } from '../../../runtime/environment'

// Keep the measurement span aligned to its container without reserving
// another gap between visible flex children.
const FlexMeasure = styled(Text, {
  'aria-hidden': true,
  position: 'absolute',
  opacity: 0,
  lineHeight: 0,
  height: 0,
  width: '100%',
  minWidth: 0,
  maxWidth: '100%',
  flexShrink: 1,
  overflow: 'hidden',
  display: 'flex',
  ...(isWeb && { children: 'w', inert: true, dir: 'ltr', userSelect: 'none' as const }),
  pointerEvents: 'none',
})

export const EnsureFlexed = createStyledHOC(
  FlexMeasure,
  function EnsureFlexed(props, ref) {
    if (useConfiguration().inText) return null
    return <FlexMeasure {...props} ref={ref} />
  }
)
