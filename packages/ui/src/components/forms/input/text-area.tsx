import { type GetProps, type ThestralUIComponent } from '../../../styling/types/types'
import { styled } from '../../../styling/styled'
import { Input } from './input.parts'
import type { InputNativeProps } from './input-native-props'
import { textAreaDefaults } from './input.shared'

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

// Styling an Input preserves its props. Override the host-specific DOM
// handlers here while keeping the cross-platform editor events and styles.
type Frame = typeof TextAreaFrame.__tama
type TextAreaEvents<Host> = Pick<
  React.TextareaHTMLAttributes<Host>,
  Extract<keyof React.DOMAttributes<Host>, `on${string}`> | 'cols' | 'wrap'
>
type TextAreaComponent = ThestralUIComponent<
  Frame[0],
  Frame[1],
  Omit<Frame[2], keyof TextAreaEvents<HTMLTextAreaElement>> &
    Pick<InputNativeProps, 'onKeyPress' | 'onScroll'> &
    TextAreaEvents<HTMLTextAreaElement & HTMLInputElement>,
  Frame[3],
  Frame[4],
  Frame[5]
>

// Infer the real host for inline handlers. The compatibility overload
// retains callbacks explicitly annotated for the original Input binding.
type WebEvents = TextAreaEvents<HTMLTextAreaElement>
type WebTextArea = React.FunctionComponent<
  Omit<React.ComponentProps<TextAreaComponent>, keyof WebEvents> & WebEvents
>
export const TextArea = TextAreaFrame as WebTextArea & TextAreaComponent

export type TextAreaProps = GetProps<typeof TextArea>
