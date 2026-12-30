import { Activity } from 'thestralui/icons'
import { XStack, Paragraph } from 'thestralui'

export const summary = 'Pair a status icon with its text label.'
export const variants =
  'Set size to a number for a fixed drawing, or choose the font size token used by the label.'
export const accessibility =
  'Keep the visible status in text so the symbol and its color are never the only clues.'

export default function Example() {
  return (
    <XStack gap="2" items="center">
      <Activity size={24} />
      <Paragraph>Recording activity</Paragraph>
    </XStack>
  )
}
