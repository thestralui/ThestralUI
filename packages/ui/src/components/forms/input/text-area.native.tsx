import { type GetProps } from '../../../styling/types/types'
import { styled } from '../../../styling/styled'
import { Input } from './input.parts.native'
import { textAreaDefaults } from './input.shared'

export const TextArea = styled(Input, {
  ...textAreaDefaults,
  // Let the native single-line editor supply its own intrinsic height.
  height: undefined,
  multiline: true,
})

export type TextAreaProps = GetProps<typeof TextArea>
