import { Paragraph, SizableText, Text } from 'thestralui'

const passage =
  'A long record wraps to a second line so clamping can be compared across the three public text components.'

export function NumberOfLinesFontStyles() {
  return (
    <>
      <Text testID="text-no-lines">{passage}</Text>
      <Paragraph testID="para-no-lines">{passage}</Paragraph>
      <SizableText testID="sized-no-lines" size="4">
        {passage}
      </SizableText>
      <Text testID="text-one-line" width={200} numberOfLines={1}>
        {passage}
      </Text>
      <Paragraph testID="para-one-line" width={200} numberOfLines={1}>
        {passage}
      </Paragraph>
      <SizableText testID="sized-one-line" size="4" width={200} numberOfLines={1}>
        {passage}
      </SizableText>
      <Text testID="text-two-lines" width={200} numberOfLines={2}>
        {passage}
      </Text>
      <Paragraph testID="para-two-lines" width={200} numberOfLines={2}>
        {passage}
      </Paragraph>
      <SizableText testID="sized-two-lines" size="4" width={200} numberOfLines={2}>
        {passage}
      </SizableText>
    </>
  )
}
