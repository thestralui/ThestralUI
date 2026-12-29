import { styled } from '../../../styling/styled'
import { View } from '../../../styling/types/native-view'
import { DrawnPageIndicator } from './drawn-page-indicator'
import type { PageIndicatorProps } from './page-indicator.types'

const KeyboardFrame = styled(View, {
  outlineWidth: 'focus-visible:2px',
  outlineColor: 'focus-visible:outline-color',
  outlineStyle: 'focus-visible:solid',
})

export function PageIndicator(props: PageIndicatorProps) {
  return <DrawnPageIndicator {...props} Frame={KeyboardFrame} />
}
