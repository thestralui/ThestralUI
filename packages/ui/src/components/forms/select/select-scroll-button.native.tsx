import { createStyledHOC } from '../../../styling/createStyledHOC'
import { styled } from '../../../styling/styled'
import { View } from '../../../styling/types/native-view'
import type { SelectScrollButtonExtraProps } from './select.types'

export const SelectScrollButtonFrame = styled(View, {
  displayName: 'SelectScrollButton',
})

export const SelectScrollUpButton = createStyledHOC(
  SelectScrollButtonFrame,
  (_props: SelectScrollButtonExtraProps) => null
)

export const SelectScrollDownButton = createStyledHOC(
  SelectScrollButtonFrame,
  (_props: SelectScrollButtonExtraProps) => null
)
