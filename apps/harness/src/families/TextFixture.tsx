import { Em, Paragraph, SizableText, Span, Strong, Text, YStack } from 'thestralui'

export function TextFixture() {
  return (
    <YStack gap="2">
      <SizableText size="3">Emphasis</SizableText>
      <Text>Inline styles</Text>
      <Paragraph>
        <Strong>Strong</Strong> and <Em>Em</Em> <Span>within a paragraph</Span>
      </Paragraph>
    </YStack>
  )
}
