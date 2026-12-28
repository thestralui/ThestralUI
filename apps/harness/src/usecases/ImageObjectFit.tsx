import { Text, View, XStack, YStack } from 'thestralui'
import { Image } from 'thestralui/unstyled'
import { TEST_IMAGE_WIDE } from './testImage'

const scales = ['contain', 'cover', 'fill', 'scale-down', 'none'] as const
const anchors = ['left', 'center', 'right', 'top', 'bottom'] as const

function ScaleSample({ scale }: { scale: (typeof scales)[number] }) {
  return (
    <YStack gap="1">
      <Text>{scale}</Text>
      <View width={140} height={140} overflow="hidden" bg="color-3">
        <Image
          id={`fit-${scale}`}
          alt={`${scale} scale`}
          objectFit={scale}
          width={140}
          height={140}
          src={TEST_IMAGE_WIDE}
        />
      </View>
    </YStack>
  )
}

function AnchorSample({ anchor }: { anchor: (typeof anchors)[number] }) {
  return (
    <YStack gap="1">
      <Text>{anchor}</Text>
      <View width={140} height={140} overflow="hidden" bg="color-3">
        <Image
          id={`pos-${anchor}`}
          alt={`${anchor} crop`}
          objectPosition={anchor}
          objectFit="cover"
          width={140}
          height={140}
          src={TEST_IMAGE_WIDE}
        />
      </View>
    </YStack>
  )
}

export function ImageObjectFit() {
  return (
    <YStack padding="3" gap="2">
      <Text>Scaling in a square viewport</Text>
      <XStack gap="2" flexWrap="wrap">
        {scales.map((scale) => (
          <ScaleSample key={scale} scale={scale} />
        ))}
      </XStack>
      <Text>Anchor of the cropped region</Text>
      <XStack gap="2" flexWrap="wrap">
        {anchors.map((anchor) => (
          <AnchorSample key={anchor} anchor={anchor} />
        ))}
      </XStack>
    </YStack>
  )
}
