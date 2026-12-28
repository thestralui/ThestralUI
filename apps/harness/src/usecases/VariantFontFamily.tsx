import { styled, Text } from 'thestralui'

export const Heading = styled(Text, {
  displayName: 'RecordHeading',
  variants: {
    level: {
      record: { fontFamily: 'body', lineHeight: '10', fontWeight: '2', fontSize: 20 },
    },
  } as const,
})

export function VariantFontFamily() {
  return (
    <Heading level="record" testID="heading" fontSize="1">
      Record heading
    </Heading>
  )
}
