import { styled, View } from '@thestralui/core'
import { DrawnPageIndicator } from './DrawnPageIndicator'
import type { PageIndicatorProps } from './pageIndicatorModel'

const KeyboardFrame = styled(View, {
  outlineWidth: 'focus-visible:2px',
  outlineColor: 'focus-visible:outline-color',
  outlineStyle: 'focus-visible:solid',
})

export function PageIndicator(props: PageIndicatorProps) {
  return <DrawnPageIndicator {...props} Frame={KeyboardFrame} />
}
