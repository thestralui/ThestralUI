import { Anchor, VisuallyHidden } from 'thestralui'

export const summary =
  'Add context to a short link label for people using a screen reader.'
export const variants =
  'The default clips its text while preserving the accessible name. Set visible to reveal it in the layout.'
export const accessibility =
  'Place supplemental text inside the control it names. Preserve the visible label at the start of its accessible name.'

export default function Example() {
  return (
    <Anchor href="https://github.com/thestralui/ThestralUI">
      Source<VisuallyHidden> for ThestralUI on GitHub</VisuallyHidden>
    </Anchor>
  )
}
