import { useState } from 'react'
import { View as NativeView } from '../components/fixtureHosts'
import { Button, Square, Theme, XStack, YStack } from 'thestralui'

export function SlowThemeReRender() {
  const [dark, setDark] = useState(false)
  const [platformViews, setPlatformViews] = useState(false)
  return (
    <Theme name={dark ? 'dark' : 'light'}>
      <YStack gap="2">
        <Button onPress={() => setDark(!dark)}>Toggle scheme</Button>
        <Button onPress={() => setPlatformViews(!platformViews)}>
          Toggle view implementation
        </Button>
        <XStack flexWrap="wrap" gap="1">
          {Array.from({ length: 10 }, (_, index) =>
            platformViews ? (
              <NativeView
                key={index}
                style={{ width: 50, height: 50, backgroundColor: dark ? 'red' : 'blue' }}
              />
            ) : (
              <Square key={index} size={50} bg="color" />
            )
          )}
        </XStack>
      </YStack>
    </Theme>
  )
}
