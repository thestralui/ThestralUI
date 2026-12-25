import { type GetProps, styled } from '@thestralui/web'
import { Input } from './Input.native'
import { resolveTextAreaSize, textAreaDefaults } from './shared'

export const TextArea = styled(Input, {
  ...textAreaDefaults,
  multiline: true,
}).resolve(resolveTextAreaSize)

export type TextAreaProps = GetProps<typeof TextArea>
