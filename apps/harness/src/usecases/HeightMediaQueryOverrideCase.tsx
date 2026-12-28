import { Square, styled, YStack } from 'thestralui'

const Frame = styled(YStack, {
  height: 100,
  width: 100,
  scale: 1,
  transformOrigin: 'left top',
})
const WideFrame = styled(YStack, {
  width: '100%',
  maxWidth: 1200,
  px: '6 md:8 lg:10',
  mx: 'auto',
  position: 'relative',
})

export function HeightMediaQueryOverrideCase() {
  return (
    <YStack gap="4" padding="4">
      <Square
        testID="test-height-scale"
        size={100}
        scale="1 height-sm:2"
        bg="purple-600"
      />
      <Square
        testID="test-height-scale-no-base"
        size={100}
        scale="height-lg:2"
        bg="blue-600"
      />
      <Square testID="test-width-scale" size={100} scale="0.8 sm:1.5" bg="red-600" />
      <Frame testID="test-styled-scale" scale="height-sm:2" bg="purple-600" />
      <Frame
        testID="test-styled-media-override"
        scale="height-sm:2"
        bg="yellow-600 height-sm:green-600"
      />
      <WideFrame
        testID="test-container-large"
        scale="1 height-sm:2"
        transformOrigin="left top"
      >
        <Square size={50} bg="red-600" />
      </WideFrame>
    </YStack>
  )
}
