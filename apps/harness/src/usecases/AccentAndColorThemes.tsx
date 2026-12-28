import { Button, Card, Square, Text, Theme, XStack, YStack } from 'thestralui'
import { TEST_IDS } from '../constants/test-ids'

const steps = [
  'color-1',
  'color-2',
  'color-3',
  'color-4',
  'color-5',
  'color-6',
  'color-7',
  'color-8',
  'color-9',
  'color-10',
  'color-11',
] as const

export function AccentAndColorThemes() {
  return (
    <YStack padding="3" gap="3" bg="background">
      <Square testID={TEST_IDS.baseBackground} size={48} bg="background" />
      <Theme name="accent">
        <YStack bg="background" gap="2">
          <Square testID={TEST_IDS.accentThemeBackground} size={48} bg="background" />
          <Text testID={TEST_IDS.accentThemeColor} color="color">
            Accent foreground
          </Text>
          <XStack gap="1">
            {steps.map((token, index) => (
              <Square
                key={token}
                testID={`palette-accent-${index + 1}`}
                size={16}
                bg={token}
              />
            ))}
          </XStack>
        </YStack>
      </Theme>
      <XStack gap="2">
        <Button testID={TEST_IDS.baseButton}>Base</Button>
        <Button theme="accent" testID={TEST_IDS.accentPropButton}>
          Accent
        </Button>
      </XStack>
      <Square testID={TEST_IDS.accentBgToken} size={48} bg="accent-background">
        <Text color="accent-color">Aa</Text>
      </Square>
      {(['yellow', 'red', 'green'] as const).map((palette) => (
        <Theme name={palette} key={palette}>
          <Card testID={`card-${palette}`} bg="background" padding="2">
            <Button testID={`button-${palette}`}>{palette}</Button>
          </Card>
        </Theme>
      ))}
    </YStack>
  )
}
