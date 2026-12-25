import { type GetProps, type ThestralUIComponent, styled } from '@thestralui/web'
import { Input } from './Input'
import type { InputNativeProps } from './InputNativeProps'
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

// Styling an Input preserves its props. Override the host-specific DOM
// handlers here while keeping the cross-platform editor events and styles.
type Frame = typeof TextAreaFrame.__tama
// Existing callers can supply callbacks annotated for the former input
// binding. React's bivariant event handlers accept both those callbacks and
// handlers written for the actual textarea DOM node.
type TextAreaDOM = React.TextareaHTMLAttributes<HTMLTextAreaElement & HTMLInputElement>
type TextAreaEvents = Pick<
  TextAreaDOM,
  Extract<keyof React.DOMAttributes<HTMLTextAreaElement>, `on${string}`> | 'cols' | 'wrap'
>
export const TextArea = TextAreaFrame.resolve(resolveTextAreaSize) as ThestralUIComponent<
  Frame[0],
  Frame[1],
  Omit<Frame[2], keyof TextAreaEvents> &
    Pick<InputNativeProps, 'onKeyPress' | 'onScroll'> &
    TextAreaEvents,
  Frame[3],
  Frame[4],
  Frame[5]
>

export type TextAreaProps = GetProps<typeof TextArea>
