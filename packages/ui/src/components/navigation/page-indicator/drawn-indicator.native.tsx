import { SameStyle } from '../../../behaviors/control-mode/drawnDesign'
import { useDirection } from '../../../hooks/use-direction'
import { TouchPageIndicator } from './same-style-page-indicator.native'
import type { PageIndicatorProps } from './page-indicator.types'

export function PageIndicator(props: PageIndicatorProps) {
  const direction = useDirection(props.direction)
  return (
    <SameStyle>
      <TouchPageIndicator key={props.testID} {...props} direction={direction} />
    </SameStyle>
  )
}
