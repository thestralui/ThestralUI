import { PureComponent, useState } from 'react'
import { Button, Square, Text, Theme, ThemeUpdate, YStack } from 'thestralui'

class Colors extends PureComponent {
  renders = 0
  render() {
    this.renders += 1
    return (
      <YStack gap="2">
        <Text testID="vars-render-count">{this.renders}</Text>
        <Square testID="vars-inherit-square" size={48} bg="background" />
        <Square testID="vars-square" size={48} bg="caseAccent" />
        <Theme name="blue">
          <ThemeUpdate caseAccent="blue:rgb(7, 7, 77)">
            <Square testID="vars-themed-square" size={48} bg="caseAccent" />
          </ThemeUpdate>
        </Theme>
        <Theme name="dark">
          <Square testID="vars-reset-square" size={48} bg="background" />
        </Theme>
        <ThemeUpdate caseAccent="rgb(1, 2, 3)">
          <Square testID="vars-nested-square" size={48} bg="caseAccent" />
        </ThemeUpdate>
      </YStack>
    )
  }
}

export function ThemeUpdateCase() {
  const [patch, setPatch] = useState(false)
  const [dark, setDark] = useState(false)
  return (
    <YStack gap="2">
      <Theme name={dark ? 'dark' : 'light'}>
        <ThemeUpdate
          caseAccent={patch ? 'rgb(200, 0, 0) dark:rgb(200, 100, 100)' : undefined}
        >
          <Colors />
        </ThemeUpdate>
      </Theme>
      <Button testID="vars-toggle-scheme" onPress={() => setDark(!dark)}>
        Change scheme
      </Button>
      <Button testID="vars-toggle-patch" onPress={() => setPatch(!patch)}>
        Change override
      </Button>
    </YStack>
  )
}
