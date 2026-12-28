import { Square, Text, useMedia, YStack } from 'thestralui'

const samples = {
  both: 'red max-md:yellow md:green',
  'md-only': 'red md:green',
  'max-md-only': 'red max-md:yellow',
  all: 'red max-md:yellow max-sm:blue md:green',
} as const

export function MediaQueryGtMd() {
  const media = useMedia()
  return (
    <YStack padding="2" gap="2">
      {(['max-sm', 'max-md', 'md'] as const).map((key) => (
        <Text key={key} testID={`media-state-${key}`}>{`${key}: ${media[key]}`}</Text>
      ))}
      {Object.entries(samples).map(([name, program]) => {
        const id = `media-test-${name}`
        return <Square key={id} id={id} testID={id} size={48} bg={program} />
      })}
    </YStack>
  )
}
