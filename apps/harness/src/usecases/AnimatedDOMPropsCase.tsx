import { YStack } from 'thestralui'

export function AnimatedDOMPropsCase() {
  return (
    <YStack
      transition="200ms"
      testID="animated-dom-props"
      nativeID="animated-dom-props-native"
      height={24}
      width={24}
      bg="color-1"
    />
  )
}
