import { useState } from 'react'
import { Button, Text, Theme, YStack } from 'thestralui'

export function ThemeChangeBasic() {
  const [blue, setBlue] = useState(false)
  const name = blue ? 'blue' : 'red'
  return (
    <YStack testID="theme-change-basic-root" gap="3">
      <Theme name={name}>
        <YStack
          testID="theme-change-basic-square"
          width={200}
          height={200}
          bg="color-4"
        />
      </Theme>
      <Text testID="theme-change-basic-label">{`Current theme: ${name}`}</Text>
      <Button testID="theme-change-basic-toggle" onPress={() => setBlue(!blue)}>
        Toggle Theme
      </Button>
    </YStack>
  )
}
