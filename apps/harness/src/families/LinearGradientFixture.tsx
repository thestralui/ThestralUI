import { YStack } from 'thestralui'
import { LinearGradient } from 'thestralui/linear-gradient'

export function LinearGradientFixture() {
  return (
    <YStack gap="3">
      <LinearGradient
        testID="palette-gradient"
        width={180}
        height={54}
        colors={['teal-700', 'teal-200']}
      />
      <LinearGradient
        width={180}
        height={54}
        testID="theme-gradient"
        colors={['background', 'color']}
        start={[0, 0]}
        end={[1, 0]}
      />
    </YStack>
  )
}
