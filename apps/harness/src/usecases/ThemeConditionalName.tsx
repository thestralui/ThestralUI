import { useState } from 'react'
import { Button, Square, Text, Theme, YStack } from 'thestralui'

export function ThemeConditionalName() {
  const [override, setOverride] = useState<'accent' | undefined>()
  return (
    <YStack gap="3" padding="4">
      <Square size={64} bg="background" id="theme-conditional-parent" />
      <Theme name={override}>
        <Square size={64} bg="background" id="theme-conditional-child" />
      </Theme>
      <Text id="theme-conditional-label">{`active: ${override === 'accent'}`}</Text>
      <Button
        id="theme-conditional-toggle"
        onPress={() => setOverride((name) => (name ? undefined : 'accent'))}
      >
        Change inherited theme
      </Button>
    </YStack>
  )
}
