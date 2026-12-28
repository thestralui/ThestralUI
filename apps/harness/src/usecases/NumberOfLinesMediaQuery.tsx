import { isWeb, SizableText, Text, useMedia } from 'thestralui'

const passage =
  'When the viewport changes, this sentence occupies enough space to distinguish wrapping from a single-line or two-line clamp.'
export function NumberOfLinesMediaQuery() {
  const { xs } = useMedia()
  return (
    <>
      <SizableText testID="no-nol" size="4" width={200}>
        {passage}
      </SizableText>
      <SizableText testID="top-level-nol" size="4" width={200} numberOfLines={1}>
        {passage}
      </SizableText>
      <SizableText
        testID="platform-web-nol"
        size="4"
        width={200}
        numberOfLines={isWeb ? 1 : undefined}
      >
        {passage}
      </SizableText>
      <SizableText
        testID="platform-web-nol-2"
        size="4"
        width={200}
        numberOfLines={isWeb ? 2 : undefined}
      >
        {passage}
      </SizableText>
      <Text testID="media-nol" width={200} numberOfLines={xs ? 1 : undefined}>
        {passage}
      </Text>
    </>
  )
}
