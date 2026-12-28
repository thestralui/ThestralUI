import { Text, View, XStack, YStack, type ViewProps } from 'thestralui'
import { Image } from 'thestralui/unstyled'
import { TEST_IMAGE_WIDE } from './testImage'

const samples = [
  { name: 'Large radius', width: 96, height: 96, borderRadius: '12' },
  { name: 'Token radius', width: 96, height: 96, borderRadius: '4' },
  { name: 'Pixel radius', width: 96, height: 96, borderRadius: 20 },
  { name: 'Default radius', width: 96, height: 96 },
  { name: 'Token dimensions', width: '10', height: '10', borderRadius: '2' },
] satisfies (Pick<ViewProps, 'width' | 'height' | 'borderRadius'> & { name: string })[]

export function ImageTokenStyle() {
  return (
    <YStack padding="3" gap="2">
      <Text>Corner and size comparisons</Text>
      <XStack gap="3">
        <YStack flex={1}>
          <Text>Image sample</Text>
        </YStack>
        <YStack flex={1}>
          <Text>View reference</Text>
        </YStack>
      </XStack>
      {samples.map(({ name, ...geometry }, index) => (
        <YStack key={name} gap="1">
          <Text>{name}</Text>
          <XStack gap="3">
            <YStack flex={1} items="flex-start">
              <Image
                id={`v2-image-${index}`}
                src={TEST_IMAGE_WIDE}
                alt={`${name} sample`}
                {...geometry}
              />
            </YStack>
            <YStack flex={1} items="flex-start">
              <View id={`view-ref-${index}`} bg="color-7" {...geometry} />
            </YStack>
          </XStack>
          <View height={1} bg="color-3" />
        </YStack>
      ))}
    </YStack>
  )
}
