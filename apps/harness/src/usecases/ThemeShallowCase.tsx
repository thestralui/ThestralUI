import { Square, Text, Theme, View, YStack } from 'thestralui'
import { TEST_IDS } from '../constants/test-ids'

function Descendants() {
  return (
    <>
      <Text color="color">Direct child</Text>
      <Theme name="light">
        <Square size={48} bg="background">
          <Text color="color">Grandchild</Text>
        </Square>
      </Theme>
    </>
  )
}

export function ThemeShallowCase() {
  return (
    <YStack gap="2" padding="4">
      <Theme name="dark">
        <View id={TEST_IDS.themeShallowNormal} bg="background" padding="3">
          <Descendants />
        </View>
      </Theme>
      <Theme name="dark">
        <View id={TEST_IDS.themeShallowEnabled} bg="background" padding="3" themeShallow>
          <Descendants />
        </View>
      </Theme>
      <View id={TEST_IDS.themeShallowContainer}>
        <Theme name="dark">
          <View id={TEST_IDS.themeShallowInner} themeShallow bg="background">
            <Text color="color">Inner content</Text>
          </View>
        </Theme>
      </View>
    </YStack>
  )
}
