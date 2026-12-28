import { H3, Paragraph, Strong, YStack } from 'thestralui'

export const summary = 'Compose a heading and a paragraph with inline emphasis.'
export const variants =
  'Use H1 through H6 for headings, Paragraph for body text, and Strong or Em for emphasis inside a sentence.'
export const accessibility =
  'Choose the heading level from the surrounding document hierarchy. Adjust font size separately when the visual treatment needs to change.'

export default function Example() {
  return (
    <YStack gap="1">
      <H3 size="5">Reading note</H3>
      <Paragraph>
        Return your copy by <Strong>Friday at noon</Strong>.
      </Paragraph>
    </YStack>
  )
}
