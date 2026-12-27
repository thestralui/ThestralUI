import { type GetProps, styled } from '@thestralui/web'
import { Input } from './Input.native'
import { textAreaDefaults } from './shared'

export const TextArea = styled(Input, {
  ...textAreaDefaults,
  // Let the native single-line editor supply its own intrinsic height.
  height: undefined,
  multiline: true,
})

export type TextAreaProps = GetProps<typeof TextArea>
