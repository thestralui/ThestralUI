import { useContext } from 'react'
import { ThemeProvider, ThemeSettingContext } from 'thestralui/theme-persistence'
import { Button, Paragraph } from 'thestralui'

function Preference() {
  const { forcedTheme } = useContext(ThemeSettingContext)
  return <Paragraph>{forcedTheme} preview</Paragraph>
}

function ChooseTheme() {
  const { set } = useContext(ThemeSettingContext)
  return <Button onPress={() => set('dark')}>Save dark theme</Button>
}

export function ThemePersistenceFixture() {
  return (
    <ThemeProvider
      attribute="data-preview"
      value={{ dark: 'dark', light: 'light' }}
      storageKey="preview-theme"
      enableColorScheme={false}
    >
      <ChooseTheme />
      <ThemeProvider forcedTheme="dark" enableColorScheme={false}>
        <Preference />
      </ThemeProvider>
    </ThemeProvider>
  )
}
