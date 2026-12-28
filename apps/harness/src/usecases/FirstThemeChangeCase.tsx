import { type ComponentRef, useCallback, useRef, useState } from 'react'
import { Input, Text, useThemeName, YStack } from 'thestralui'

function ThemeName() {
  return <Text testID="first-theme-name">{useThemeName()}</Text>
}

export function FirstThemeChangeCase() {
  const [theme, setTheme] = useState<'dark_red'>()
  const firstInput = useRef<ComponentRef<typeof Input>>(null)
  const [identity, setIdentity] = useState('pending')
  const trackInput = useCallback((node: ComponentRef<typeof Input> | null) => {
    if (node) {
      firstInput.current ??= node
      setIdentity(node === firstInput.current ? 'original' : 'replaced')
    }
  }, [])

  return (
    <YStack {...(theme ? { theme } : {})} padding="4" gap="2">
      <Input
        theme={theme}
        ref={trackInput}
        testID="first-theme-input"
        aria-label="Draft"
        placeholder="Draft"
        onChangeText={() => setTheme('dark_red')}
      />
      <ThemeName />
      <Text testID="first-theme-identity">{identity}</Text>
    </YStack>
  )
}
