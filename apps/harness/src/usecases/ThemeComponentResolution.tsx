import { Text, Theme, useThemeName, YStack } from 'thestralui'
import { TEST_IDS } from '../constants/test-ids'

function NameAtBoundary({ id }: { id: string }) {
  const name = useThemeName()
  return (
    <Text id={id} color="color" backgroundColor="background">
      {name}
    </Text>
  )
}

export function ThemeComponentResolution() {
  return (
    <YStack gap="2" padding="4">
      <Theme name="dark_green">
        <NameAtBoundary id={TEST_IDS.themeExplicitSchemeDirect} />
      </Theme>
      <Theme name="light_green">
        <NameAtBoundary id={TEST_IDS.themeInheritSchemeDirect} />
      </Theme>
      <Theme name="light_blue_level2">
        <NameAtBoundary id={TEST_IDS.themeLevel2Direct} />
      </Theme>
      <Theme name="blue">
        <Theme name="dark_green">
          <NameAtBoundary id={TEST_IDS.themeExplicitSchemeNested} />
        </Theme>
        <Theme name="level2">
          <NameAtBoundary id={TEST_IDS.themeLevel2Nested} />
        </Theme>
      </Theme>
      <Theme name="light">
        <Theme name="green">
          <NameAtBoundary id={TEST_IDS.themeInheritSchemeNested} />
        </Theme>
      </Theme>
    </YStack>
  )
}
