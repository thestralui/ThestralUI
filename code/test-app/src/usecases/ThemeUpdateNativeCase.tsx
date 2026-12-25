import { useState } from 'react'
import { Appearance } from '../components/fixtureHosts'
import {
  Button,
  Square,
  Text,
  ThemeUpdate,
  useTheme,
  useThemeName,
  YStack,
} from 'thestralui'

function isDynamic(color: unknown) {
  return color !== null && typeof color === 'object' && 'dynamic' in color
}

function ColorReadings() {
  const theme = useTheme()
  const name = useThemeName()
  const readings = [
    ['env', `env:${name}/${Appearance.getColorScheme()}`],
    ['val', `val:${theme.caseAccent?.val}`],
    ['dynamic', `dynamic:${isDynamic(theme.caseAccent?.get?.())}`],
    ['ref-val', `ref:${theme.caseSurface?.val}`],
    ['ref-dynamic', `refDynamic:${isDynamic(theme.caseSurface?.get?.())}`],
  ]
  return (
    <YStack gap="2">
      {readings.map(([id, value]) => (
        <Text key={id} testID={`vars-native-${id}`}>
          {value}
        </Text>
      ))}
      <Square testID="vars-native-square" size={48} bg="caseAccent" />
    </YStack>
  )
}

export function ThemeUpdateNativeCase() {
  const [applied, setApplied] = useState(false)
  return (
    <YStack gap="3">
      <ThemeUpdate
        caseAccent={applied ? 'rgb(200, 0, 0) dark:rgb(200, 100, 100)' : undefined}
        caseSurface={applied ? 'color' : undefined}
      >
        <ColorReadings />
      </ThemeUpdate>
      <Button testID="vars-native-toggle" onPress={() => setApplied(!applied)}>
        Toggle patch
      </Button>
    </YStack>
  )
}
