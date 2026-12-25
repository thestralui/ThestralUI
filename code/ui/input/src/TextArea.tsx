import { type GetProps, styled } from '@thestralui/web'
import { Input } from './Input'
import { resolveTextAreaSize, textAreaDefaults } from './shared'

/**
 * A web-aligned textarea component (multi-line input).
 * @see — Docs https://github.com/roopism/thestralUI
 */
const TextAreaFrame = styled(Input, {
  render: 'textarea',
  // Preserve newlines when editing in Firefox.
  whiteSpace: 'pre-wrap',
  ...textAreaDefaults,
})

export const TextArea = TextAreaFrame.resolve(resolveTextAreaSize)

export type TextAreaProps = GetProps<typeof TextArea>
