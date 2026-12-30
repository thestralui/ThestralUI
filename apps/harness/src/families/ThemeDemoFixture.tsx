import { FontLanguage, ThemeProvider } from 'thestralui/styling'
import { FontLanguage as UILanguage } from 'thestralui/unstyled'
import { useState } from 'react'
import {
  Button,
  FontLanguage as BundleLanguage,
  Text,
  ThemeUpdate,
  YStack,
} from 'thestralui'
import { DemoVariants } from './DemoVariants'

export function ThemeDemoFixture() {
  const [night, setNight] = useState(false)
  return (
    <DemoVariants
      title="Station display"
      variants={[
        { label: 'Core', Language: FontLanguage },
        { label: 'UI', Language: UILanguage },
        { label: 'Bundle', Language: BundleLanguage },
      ]}
    >
      {({ Language }) => (
        <ThemeProvider isSubtreeRoot defaultTheme={night ? 'dark' : 'light'}>
          <ThemeUpdate caseAccent="blue-800 dark:blue-200">
            <YStack p="4" gap="3" bg="background">
              <Text color="caseAccent">Next stop · Kyoto</Text>
              <Language body="ja">
                <Text fontFamily="body">次は京都です</Text>
              </Language>
              <Button onPress={() => setNight(!night)}>
                {night ? 'Use day colours' : 'Use night colours'}
              </Button>
            </YStack>
          </ThemeUpdate>
        </ThemeProvider>
      )}
    </DemoVariants>
  )
}
