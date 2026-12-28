import { Square, Theme, YStack } from 'thestralui'
import { TEST_IDS } from '../constants/test-ids'

export function ThemeNested() {
  return (
    <YStack gap="2" padding="3">
      <Theme name="light_blue_level3">
        <Square id={TEST_IDS.nestedThemeDirect} size={40} bg="background" />
        <Square id={TEST_IDS.nestedLevel3Direct} size={40} bg="background" />
      </Theme>
      <Theme name="blue">
        <Theme name="level3">
          <Square id={TEST_IDS.nestedThemeNested} size={40} bg="background" />
        </Theme>
        <Theme name="level2">
          <Theme name="level2">
            <Square id={TEST_IDS.nestedLevel3Composed} size={40} bg="background" />
          </Theme>
        </Theme>
      </Theme>
      <Theme name="light">
        <Theme name="blue">
          <Theme name="level3">
            <Square id={TEST_IDS.nestedThemeWithParent} size={40} bg="background" />
          </Theme>
        </Theme>
      </Theme>
      <Theme name="light_red_level2">
        <Square id={TEST_IDS.nestedThemeRedDirect} size={40} bg="background" />
      </Theme>
      <Theme name="red">
        <Theme name="level2">
          <Square id={TEST_IDS.nestedThemeRedNested} size={40} bg="background" />
        </Theme>
      </Theme>
      <Theme name="light_level3">
        <Square id={TEST_IDS.nestedThemeNoColor} size={40} bg="background" />
      </Theme>
    </YStack>
  )
}
