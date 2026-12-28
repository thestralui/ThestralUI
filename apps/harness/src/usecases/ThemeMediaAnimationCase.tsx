import { Square, Text, YStack } from 'thestralui'

export function ThemeMediaAnimationCase() {
  return (
    <YStack gap="3" padding="4">
      <Text>Static and animated theme colors</Text>
      <Square
        size={96}
        bg="color-1 dark:color-3"
        testID="theme-media-static"
        data-testid="theme-media-static"
      />
      <Square
        size={96}
        bg="color-1 dark:color-3"
        testID="theme-media-animated"
        data-testid="theme-media-animated"
        transition="quick"
      />
    </YStack>
  )
}
