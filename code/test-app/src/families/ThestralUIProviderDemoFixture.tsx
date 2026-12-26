import { useState } from 'react'
import { Button, Text, ThestralUIProvider, YStack } from 'thestralui'
import config from '../thestralui.config'

export function ThestralUIProviderDemoFixture() {
  const [dark, setDark] = useState(true)
  return (
    <YStack gap="3" p="4">
      <Text>Host application</Text>
      <ThestralUIProvider
        config={config}
        isSubtreeRoot
        defaultTheme={dark ? 'dark' : 'light'}
      >
        <YStack gap="3" p="4" bg="background" rounded="4">
          <Text color={dark ? 'white' : 'black'}>
            {dark ? 'Night reading' : 'Day reading'}
          </Text>
          <Button onPress={() => setDark(!dark)}>Change reader theme</Button>
        </YStack>
      </ThestralUIProvider>
    </YStack>
  )
}
