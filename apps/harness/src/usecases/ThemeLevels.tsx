import { Button, Square, Text, Theme, useThemeName, YStack } from 'thestralui'

function Name({ id }: { id: string }) {
  return (
    <Text id={id} testID={id}>
      {useThemeName()}
    </Text>
  )
}

export function ThemeLevels() {
  return (
    <YStack gap="3" testID="theme-levels-root">
      {(['light', 'dark'] as const).map((scheme) => (
        <Theme name={scheme} key={scheme}>
          <YStack bg="background">
            <Name id={`${scheme}-base-name`} />
            <Theme name="level2">
              <YStack id={`${scheme}-panel`} testID={`${scheme}-panel`} bg="background">
                <Name id={`${scheme}-panel-name`} />
                <Button id={`${scheme}-button`} testID={`${scheme}-button`}>
                  <Name id={`${scheme}-button-name`} />
                </Button>
              </YStack>
            </Theme>
            <Theme name={`${scheme}_level3`}>
              <Square
                id={`${scheme}-level3-reference`}
                testID={`${scheme}-level3-reference`}
                size={24}
                bg="background"
              />
            </Theme>
          </YStack>
        </Theme>
      ))}
      <Theme name="light">
        <Button theme="red" id="red-level-button" testID="red-level-button">
          <Name id="red-level-button-name" />
        </Button>
        <Theme name="light_red_level2">
          <Square
            id="red-level-reference"
            testID="red-level-reference"
            size={24}
            bg="background"
          />
        </Theme>
      </Theme>
    </YStack>
  )
}
